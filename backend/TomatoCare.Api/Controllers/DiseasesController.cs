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
        [FromQuery] PageQuery page, [FromQuery, StringLength(120)] string? query, CancellationToken cancellation) =>
        catalog.ListAsync(page, query, true, cancellation);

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
        [FromQuery] PageQuery page, [FromQuery, StringLength(120)] string? query,
        [FromQuery] bool? published, CancellationToken cancellation) =>
        catalog.ListAsync(page, query, published, cancellation);

    [HttpPost]
    public async Task<ActionResult<DiseaseDetails>> Create(DiseaseInput input, CancellationToken cancellation)
    {
        var (row, conflict) = await catalog.SaveAsync(null, input, cancellation);
        if (conflict) return Problem(statusCode: 409, title: "Mã bệnh đã tồn tại.");
        return CreatedAtAction(nameof(DiseasesController.Detail), "Diseases", new { idOrClassName = row!.Id }, row);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<DiseaseDetails>> Update(Guid id, DiseaseInput input, CancellationToken cancellation)
    {
        var (row, conflict) = await catalog.SaveAsync(id, input, cancellation);
        if (conflict) return Problem(statusCode: 409, title: "Mã bệnh đã tồn tại.");
        return row is null ? NotFound() : Ok(row);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellation) =>
        await catalog.UnpublishAsync(id, cancellation) ? NoContent() : NotFound();
}
