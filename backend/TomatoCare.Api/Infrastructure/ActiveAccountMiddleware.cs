using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using TomatoCare.Api.Data;

namespace TomatoCare.Api.Infrastructure;

internal sealed class ActiveAccountMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context, TomatoCareDb db)
    {
        if (context.User.Identity?.IsAuthenticated != true)
        {
            await next(context);
            return;
        }

        bool active;
        try
        {
            active = Guid.TryParse(context.User.FindFirstValue("session_id"), out var session) &&
                await db.Database.SqlQuery<bool>(
                    $"select tomatocare_private.account_session_is_active({session}) as \"Value\"")
                    .SingleAsync(context.RequestAborted);
        }
        catch (Exception error) when (error is NpgsqlException or TimeoutException ||
            error is InvalidOperationException { InnerException: NpgsqlException })
        {
            await Results.Problem(statusCode: 503, title: "Chưa thể xác minh phiên đăng nhập. Vui lòng thử lại.")
                .ExecuteAsync(context);
            return;
        }

        if (!active)
        {
            await Results.Problem(statusCode: 403, title: "Tài khoản hoặc phiên đăng nhập không còn hoạt động.")
                .ExecuteAsync(context);
            return;
        }

        await next(context);
    }
}
