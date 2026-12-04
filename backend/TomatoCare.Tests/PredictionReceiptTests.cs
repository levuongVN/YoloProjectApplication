using Microsoft.AspNetCore.DataProtection;
using TomatoCare.Api.Contracts;
using TomatoCare.Api.Services;
using Xunit;

namespace TomatoCare.Tests;

public sealed class PredictionReceiptTests
{
    private static readonly PredictionResponse Report = new(null, "mock",
        new("Mock Tomato Leaf", "mock-0.3", "classification"), new("early_blight", 0.87, false), [], 0, null, []);

    [Fact]
    public void ReceiptRetainsServerResultAndRejectsReplayAcrossIntentOrOwner()
    {
        var receiptService = new PredictionReceipts(new EphemeralDataProtectionProvider(), TimeProvider.System);
        var user = Guid.NewGuid();
        var intent = Guid.NewGuid();
        var receipt = receiptService.Issue(user, intent, "image-hash", "image/jpeg", null, Report);
        var verified = Assert.IsType<PredictionReceipt>(receiptService.Read(receipt, user, intent));
        Assert.Equal("image-hash", verified.ImageHash);
        Assert.Equal(0.87, verified.Result.Prediction?.Confidence);
        Assert.Equal("mock", verified.Result.Mode);
        Assert.Null(receiptService.Read(receipt, user, Guid.NewGuid()));
        Assert.Null(receiptService.Read(receipt, Guid.NewGuid(), intent));
        Assert.Null(receiptService.Read("A" + receipt, user, intent));
    }

    [Fact]
    public void GuestReceiptAllowsSignInWithSameIntentAndExpires()
    {
        var clock = new TestClock();
        var receiptService = new PredictionReceipts(new EphemeralDataProtectionProvider(), clock);
        var intent = Guid.NewGuid();
        var user = Guid.NewGuid();
        var receipt = receiptService.Issue(null, intent, "photo", "image/jpeg", null, Report);
        Assert.NotNull(receiptService.Read(receipt, user, intent));
        clock.Now = clock.Now.AddMinutes(20);
        Assert.Null(receiptService.Read(receipt, user, intent, out var expired));
        Assert.True(expired);
        Assert.Null(receiptService.Read(receipt, user, Guid.NewGuid(), out var wrongIntentExpired));
        Assert.False(wrongIntentExpired);
    }

    private sealed class TestClock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = DateTimeOffset.Parse("2026-12-01T00:00:00Z");
        public override DateTimeOffset GetUtcNow() => Now;
    }
}
