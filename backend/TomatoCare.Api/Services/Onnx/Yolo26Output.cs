using TomatoCare.Api.Contracts;

namespace TomatoCare.Api.Services.Onnx;

internal readonly record struct PixelBox(float X1, float Y1, float X2, float Y2)
{
    internal bool Valid => float.IsFinite(X1) && float.IsFinite(Y1) && float.IsFinite(X2) &&
        float.IsFinite(Y2) && X2 > X1 && Y2 > Y1;

    internal double IoU(PixelBox other)
    {
        var intersection = Math.Max(0d, (double)Math.Min(X2, other.X2) - Math.Max(X1, other.X1)) *
            Math.Max(0d, (double)Math.Min(Y2, other.Y2) - Math.Max(Y1, other.Y1));
        var area = ((double)X2 - X1) * ((double)Y2 - Y1);
        var otherArea = ((double)other.X2 - other.X1) * ((double)other.Y2 - other.Y1);
        return intersection / (area + otherArea - intersection);
    }
}

internal static class Yolo26Output
{
    private readonly record struct Candidate(int Index, int ClassId, float Score, PixelBox Box);

    internal static Detection[] Decode(ReadOnlySpan<float> tensor, Letterbox transform, CancellationToken cancellation = default)
    {
        const int count = Yolo26Model.CandidateCount;
        if (tensor.Length != count * Yolo26Model.Channels)
            throw new InvalidDataException("Unexpected detection tensor length.");

        var candidates = new List<Candidate>();
        for (int i = 0; i < count; i++)
        {
            int classId = 0;
            var score = tensor[4 * count + i];
            bool validScores = IsScore(score);
            for (int c = 1; c < Yolo26Model.Classes.Length; c++)
            {
                var value = tensor[(4 + c) * count + i];
                validScores &= IsScore(value);
                if (value > score) (classId, score) = (c, value);
            }
            // Ultralytics applies strict greater-than in raw-output NMS.
            if (!validScores || score <= Yolo26Model.Confidence) continue;
            var (x, y, width, height) = (tensor[i], tensor[count + i], tensor[2 * count + i], tensor[3 * count + i]);
            var box = new PixelBox(x - width / 2, y - height / 2, x + width / 2, y + height / 2);
            if (box.Valid) candidates.Add(new(i, classId, score, box));
        }
        candidates.Sort((left, right) => left.Score == right.Score
            ? left.Index.CompareTo(right.Index) : right.Score.CompareTo(left.Score));

        // max_nms=30000 exceeds all 8400 anchors. Finish NMS before clipping into the original image.
        var kept = new List<Candidate>();
        foreach (var candidate in candidates)
        {
            cancellation.ThrowIfCancellationRequested();
            if (kept.Any(previous => previous.ClassId == candidate.ClassId &&
                previous.Box.IoU(candidate.Box) > Yolo26Model.NmsIou)) continue;
            kept.Add(candidate);
            if (kept.Count == Yolo26Model.MaxDetections) break;
        }

        List<Detection> detections = [];
        foreach (var item in kept)
        {
            var box = item.Box;
            var x1 = Normalize(box.X1, transform.Left, transform.Scale, transform.Width);
            var x2 = Normalize(box.X2, transform.Left, transform.Scale, transform.Width);
            var y1 = Normalize(box.Y1, transform.Top, transform.Scale, transform.Height);
            var y2 = Normalize(box.Y2, transform.Top, transform.Scale, transform.Height);
            if (x2 <= x1 || y2 <= y1) continue;
            var kind = Yolo26Model.Classes[item.ClassId];
            detections.Add(new(kind.Key, Math.Round(item.Score, 8), [x1, y1, x2, y2], item.ClassId, kind.Label, kind.Category));
        }
        return detections.ToArray();
    }

    internal static (PredictionCandidate? Primary, TopPrediction[] Classes) Summarize(Detection[] detections)
    {
        var primary = detections.FirstOrDefault(item => item.ClassId != 1) ?? detections.FirstOrDefault();
        var top = detections.DistinctBy(item => item.ClassId).Take(3)
            .Select(item => new TopPrediction(item.ClassName, item.Confidence, item.DisplayNameVi)).ToArray();
        return (primary is null ? null : new(primary.ClassName, primary.Confidence, false), top);
    }

    private static bool IsScore(float value) => float.IsFinite(value) && value is >= 0 and <= 1;
    private static double Normalize(float coordinate, int pad, double scale, int originalSize) =>
        Math.Round(Math.Clamp((coordinate - pad) / scale / originalSize, 0d, 1d), 7);
}
