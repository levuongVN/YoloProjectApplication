export const cleanRetrainStudy = {
  datasetId: "Clean Retrain v1",
  fingerprint: "92f022dc76c42aefbfc264c2df7c40ef5402b3189aad699caad233772df8cb50",
  split: "Test",
  images: 404,
  classes: 9,
  ultralytics: "8.4.202",
  imageSide: 640,
  batch: 16,
  evaluationConfidence: 0.001,
  notesUrl: "https://github.com/levuongVN/YoloProjectApplication/blob/main/docs/FINAL_DEFENSE_CLOSEOUT.md#bằng-chứng-nghiên-cứu",
  validationSelection: { model: "YOLO26-M", map5095: 0.869362, runnerUp: "YOLO12-M", runnerUpMap5095: 0.868529 },
} as const;

type ComparisonRow = { model: string; precision: number; recall: number; map50: number; map5095: number };

export const cleanTestComparison: readonly ComparisonRow[] = [
  { model: "YOLO26-M", precision: 0.938180, recall: 0.892226, map50: 0.962047, map5095: 0.881326 },
  { model: "YOLOv10-M", precision: 0.928655, recall: 0.873660, map50: 0.946739, map5095: 0.873003 },
  { model: "YOLO12-M", precision: 0.938137, recall: 0.877232, map50: 0.944847, map5095: 0.867920 },
  { model: "YOLOv8-M", precision: 0.930779, recall: 0.883608, map50: 0.939745, map5095: 0.865308 },
  { model: "YOLO11-M", precision: 0.924389, recall: 0.888965, map50: 0.948969, map5095: 0.865075 },
  { model: "YOLOv9-M", precision: 0.941928, recall: 0.884442, map50: 0.942762, map5095: 0.864381 },
  { model: "YOLOv5u-M", precision: 0.942349, recall: 0.862350, map50: 0.939483, map5095: 0.856529 },
];

// Class order follows the export mapping. Values are shown in the Clean Retrain notebook, cell 36.
export const officialTestApByClass = [
  0.880842, 0.812452, 0.899540, 0.937012, 0.930686, 0.883509, 0.842055, 0.936696, 0.809145,
] as const;
