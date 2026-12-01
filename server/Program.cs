using System.Collections.Concurrent;
using System.Net;
using System.Net.Mail;
using System.Text;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.Extensions.FileProviders;

var builder = WebApplication.CreateBuilder(args);
var staticRoot = Path.GetFullPath(Path.Combine(builder.Environment.ContentRootPath, ".."));
builder.Environment.WebRootPath = staticRoot;

var app = builder.Build();

app.UseForwardedHeaders(new ForwardedHeadersOptions
{
    ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto
});

app.Use(async (context, next) =>
{
    context.Response.Headers.XContentTypeOptions = "nosniff";
    context.Response.Headers.XFrameOptions = "DENY";
    context.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    context.Response.Headers.ContentSecurityPolicy =
        "default-src 'self'; img-src 'self' https://* data:; " +
        "style-src 'self' https://fonts.googleapis.com; " +
        "font-src 'self' https://fonts.gstatic.com; " +
        "script-src 'self'; connect-src 'self'; " +
        "frame-ancestors 'none'; base-uri 'self'; form-action 'self'";
    await next();
});

var submittedIds = new ConcurrentDictionary<string, DateTimeOffset>();
var submissionAttempts = new ConcurrentDictionary<string, (DateTimeOffset WindowStart, int Count)>();
var acceptedServices = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
{
    "Wedding Photography", "Birthday Photography", "Family Photography",
    "Corporate Photography", "Baby Shower Photography",
    "Traditional Ceremony Photography", "Event Coverage", "Videography",
    "Video Editing", "Live Streaming"
};
var publicRootFiles = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
{
    "/", "/index.html", "/404.html",
    "/style.css", "/script.js", "/theme.js",
    "/robots.txt", "/sitemap.xml", "/site.webmanifest",
    "/favicon.ico", "/favicon.svg", "/apple-touch-icon.png",
    "/icon-192.png", "/icon-512.png",
    "/privacy", "/privacy/", "/privacy/index.html",
    "/terms", "/terms/", "/terms/index.html"
};

static bool IsAllowedPublicPath(string requestPath, HashSet<string> rootFiles)
{
    if (rootFiles.Contains(requestPath))
    {
        return true;
    }

    if (requestPath.StartsWith("/assets/", StringComparison.OrdinalIgnoreCase))
    {
        var fileName = requestPath["/assets/".Length..];
        return !string.IsNullOrWhiteSpace(fileName) &&
            !fileName.Contains('/') &&
            !fileName.Contains('\\') &&
            !fileName.StartsWith('.');
    }

    return false;
}

static void PruneExpiredEntries(
    ConcurrentDictionary<string, DateTimeOffset> ids,
    ConcurrentDictionary<string, (DateTimeOffset WindowStart, int Count)> attempts,
    DateTimeOffset now)
{
    foreach (var entry in ids)
    {
        if (now - entry.Value >= TimeSpan.FromHours(24))
        {
            ids.TryRemove(entry.Key, out _);
        }
    }

    foreach (var entry in attempts)
    {
        if (now - entry.Value.WindowStart >= TimeSpan.FromMinutes(10))
        {
            attempts.TryRemove(entry.Key, out _);
        }
    }
}

app.MapPost("/api/inquiries", async (HttpContext context) =>
{
    if (!context.Request.HasFormContentType)
    {
        return Results.BadRequest(new { success = false, message = "A valid form submission is required." });
    }

    IFormCollection form;
    try
    {
        form = await context.Request.ReadFormAsync();
    }
    catch (Exception)
    {
        return Results.BadRequest(new { success = false, message = "The form submission could not be read. Please check your entries and try again." });
    }
    var remoteAddress = context.Connection.RemoteIpAddress?.ToString() ?? "unknown";
    var now = DateTimeOffset.UtcNow;

    if (submittedIds.Count > 500 || submissionAttempts.Count > 500)
    {
        PruneExpiredEntries(submittedIds, submissionAttempts, now);
    }

    var attempt = submissionAttempts.AddOrUpdate(
        remoteAddress,
        _ => (now, 1),
        (_, existing) =>
        {
            if (now - existing.WindowStart >= TimeSpan.FromMinutes(10))
            {
                return (now, 1);
            }
            return (existing.WindowStart, existing.Count + 1);
        });

    if (attempt.Count > 5)
    {
        return Results.Json(
            new { success = false, message = "Too many submissions. Please try again after 10 minutes." },
            statusCode: 429);
    }

    if (!string.IsNullOrWhiteSpace(form["_honey"].ToString()))
    {
        return Results.BadRequest(new { success = false, message = "The submission could not be accepted." });
    }

    var submissionId = form["submission_id"].ToString().Trim();
    if (submissionId.Length < 16 || submissionId.Length > 128)
    {
        submissionId = Guid.NewGuid().ToString();
    }

    if (!submittedIds.TryAdd(submissionId, now))
    {
        return Results.Ok(new
        {
            success = true,
            duplicate = true,
            message = "This inquiry was already submitted."
        });
    }

    var name = Regex.Replace(form["name"].ToString().Trim(), @"[\r\n]+", " ");
    var email = Regex.Replace(form["email"].ToString().Trim(), @"[\r\n]+", "");
    var phone = form["phone"].ToString().Trim();
    var location = form["location"].ToString().Trim();
    var dateText = form["date"].ToString().Trim();
    var service = form["service"].ToString().Trim();
    var packageName = form["package"].ToString().Trim();
    var message = form["message"].ToString().Trim();
    var consent = form["privacy_consent"].ToString();

    var phoneDigits = Regex.Replace(phone, @"\D", "");
    var emailValid = email.Length <= 254 &&
        Regex.IsMatch(email, @"^[^@\s]+@[^@\s]+\.[^@\s]+$", RegexOptions.IgnoreCase);

    if (name.Length is < 2 or > 100 ||
        !emailValid ||
        phoneDigits.Length is < 7 or > 15 ||
        location.Length is < 2 or > 160 ||
        message.Length is < 10 or > 2000 ||
        !acceptedServices.Contains(service) ||
        consent != "accepted")
    {
        submittedIds.TryRemove(submissionId, out _);
        return Results.BadRequest(new
        {
            success = false,
            message = "Please check your name, contact details, location, service, consent, and project details."
        });
    }

    if (!DateTime.TryParse(dateText, out var eventDate) ||
        eventDate.Date < DateTime.UtcNow.Date ||
        eventDate.Date > DateTime.UtcNow.Date.AddYears(5))
    {
        submittedIds.TryRemove(submissionId, out _);
        return Results.BadRequest(new
        {
            success = false,
            message = "Please select a valid future event date."
        });
    }

    var smtpHost = builder.Configuration["Smtp:Host"];
    var smtpPortText = builder.Configuration["Smtp:Port"];
    var smtpUser = builder.Configuration["Smtp:User"];
    var smtpPassword = builder.Configuration["Smtp:Password"];
    var smtpFrom = builder.Configuration["Smtp:From"];
    var recipient = builder.Configuration["Smtp:Recipient"] ?? "Cyrilsitati886@gmail.com";

    if (string.IsNullOrWhiteSpace(smtpHost) ||
        !int.TryParse(smtpPortText, out var smtpPort) ||
        string.IsNullOrWhiteSpace(smtpUser) ||
        string.IsNullOrWhiteSpace(smtpPassword) ||
        string.IsNullOrWhiteSpace(smtpFrom))
    {
        submittedIds.TryRemove(submissionId, out _);
        return Results.Json(
            new
            {
                success = false,
                message = "Inquiry delivery is not configured yet. Please email or WhatsApp the studio."
            },
            statusCode: 503);
    }

    var body = new StringBuilder()
        .AppendLine("New CVN MEDIA HUB booking inquiry")
        .AppendLine()
        .AppendLine($"Submission ID: {submissionId}")
        .AppendLine($"Name: {name}")
        .AppendLine($"Email: {email}")
        .AppendLine($"Phone: {phone}")
        .AppendLine($"Location: {location}")
        .AppendLine($"Preferred date: {eventDate:yyyy-MM-dd}")
        .AppendLine($"Service: {service}")
        .AppendLine($"Package: {(string.IsNullOrWhiteSpace(packageName) ? "Not sure yet" : packageName)}")
        .AppendLine()
        .AppendLine("Project details:")
        .AppendLine(message);

    try
    {
        using var smtp = new SmtpClient(smtpHost, smtpPort)
        {
            EnableSsl = true,
            Credentials = new NetworkCredential(smtpUser, smtpPassword),
            DeliveryMethod = SmtpDeliveryMethod.Network,
            Timeout = 15000
        };
        using var mail = new MailMessage
        {
            From = new MailAddress(smtpFrom, "CVN MEDIA HUB Website"),
            Subject = "New CVN MEDIA HUB booking inquiry",
            Body = body.ToString(),
            ReplyToList = { new MailAddress(email, name) }
        };
        mail.To.Add(recipient);

        await smtp.SendMailAsync(mail);
        return Results.Ok(new
        {
            success = true,
            message = "Your inquiry was accepted and sent to the studio."
        });
    }
    catch (Exception)
    {
        submittedIds.TryRemove(submissionId, out _);
        return Results.Json(
            new
            {
                success = false,
                message = "The inquiry could not be delivered. Please email or WhatsApp the studio."
            },
            statusCode: 502);
    }
});

var fileProvider = new PhysicalFileProvider(staticRoot);

app.UseWhen(
    context => HttpMethods.IsGet(context.Request.Method) || HttpMethods.IsHead(context.Request.Method),
    branch =>
    {
        branch.Use(async (context, next) =>
        {
            var path = context.Request.Path.Value ?? "/";
            if (!IsAllowedPublicPath(path, publicRootFiles))
            {
                context.Response.StatusCode = 404;
                if (Path.HasExtension(path.TrimEnd('/')))
                {
                    await context.Response.WriteAsync("Not Found");
                }
                else
                {
                    context.Response.ContentType = "text/html";
                    await context.Response.SendFileAsync(Path.Combine(staticRoot, "404.html"));
                }
                return;
            }

            await next();
        });

        branch.UseDefaultFiles(new DefaultFilesOptions
        {
            FileProvider = fileProvider
        });
        branch.UseStaticFiles(new StaticFileOptions
        {
            FileProvider = fileProvider,
            RequestPath = ""
        });
    });

app.MapGet("/privacy", () => Results.Redirect("/privacy/", permanent: true));
app.MapGet("/terms", () => Results.Redirect("/terms/", permanent: true));

app.MapFallback(async context =>
{
    var requestPath = context.Request.Path.Value?.TrimEnd('/') ?? "";
    if (Path.HasExtension(requestPath))
    {
        context.Response.StatusCode = 404;
        await context.Response.WriteAsync("Not Found");
        return;
    }

    var notFoundPage = Path.Combine(staticRoot, "404.html");
    context.Response.StatusCode = 404;
    context.Response.ContentType = "text/html";
    await context.Response.SendFileAsync(notFoundPage);
});

app.Run();
