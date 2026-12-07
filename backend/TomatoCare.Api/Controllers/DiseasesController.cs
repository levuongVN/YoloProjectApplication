using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TomatoCare.Api.Contracts;
using TomatoCare.Api.Services;

namespace TomatoCare.Api.Controllers;

[ApiController, Route("api/diseases"), AllowAnonymous]
public sealed class DiseasesController(DiseaseCatalog catalog) : ControllerBase
{
    [HttpGet]
    public Task<PageResult<DiseaseDetails>> List(
        [FromQuery] PageQuery options, [FromQuery, StringLength(120)] string? query, CancellationToken cancellation) =>
        catalog.ListAsync(options, query, true, cancellation);

    [HttpGet("{idOrClassName}")]
    public async Task<ActionResult<DiseaseDetails>> Detail(string idOrClassName, CancellationToken cancellation)
    {
        var row = await catalog.GetPublishedAsync(idOrClassName, cancellation);
        return row is null ? NotFound() : Ok(row);
    }
}

[ApiController, Route("api/admin/diseases"), Authorize(Policy = "Admin")]
public sealed class AdminDiseasesController(DiseaseCatalog catalog) : ControllerBase
{
    [HttpGet]
    public Task<PageResult<DiseaseDetails>> List(
        [FromQuery] PageQuery options, [FromQuery, StringLength(120)] string? query,
        [FromQuery] bool? published, [FromQuery] bool? supported,
        [FromQuery, RegularExpression("^(fungal|oomycete|bacterial|viral|healthy|pest|other)$")] string? category,
        CancellationToken cancellation) =>
        catalog.ListAsync(options, query, published, cancellation, category, supported);

    [HttpPost]
    public async Task<ActionResult<DiseaseDetails>> Create(DiseaseInput input, CancellationToken cancellation)
    {
        var (row, conflict) = await catalog.SaveAsync(null, input, cancellation);
        if (conflict is not null) return ClassConflict(conflict);
        return CreatedAtAction(nameof(DiseasesController.Detail), "Diseases", new { idOrClassName = row!.Id }, row);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<DiseaseDetails>> Update(Guid id, DiseaseInput input, CancellationToken cancellation)
    {
        var (row, conflict) = await catalog.SaveAsync(id, input, cancellation);
        if (conflict is not null) return ClassConflict(conflict);
        return row is null ? NotFound() : Ok(row);
    }

    private ObjectResult ClassConflict(string code) => Problem(statusCode: 409,
        title: code switch
        {
            "class_locked" => "Mã lớp của YOLO26-M được khóa theo model.",
            "healthy_category_locked" => "Nhóm Khỏe mạnh chỉ dành cho lớp Lá khỏe.",
            _ => "Mã bệnh đã tồn tại."
        },
        extensions: new Dictionary<string, object?> { ["code"] = code });

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellation) =>
        await catalog.UnpublishAsync(id, cancellation) ? NoContent() : NotFound();
}
