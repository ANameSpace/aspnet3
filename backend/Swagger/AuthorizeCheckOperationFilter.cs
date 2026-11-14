using System;
using System.Linq;
using Microsoft.AspNetCore.Authorization;
using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace PSite3.Swagger;

/// <summary>
/// Добавляет требование Bearer-токена только к тем операциям, которые реально
/// защищены атрибутом [Authorize], чтобы в Swagger замок не появлялся у всех методов.
/// </summary>
public sealed class AuthorizeCheckOperationFilter : IOperationFilter
{
    public void Apply(OpenApiOperation operation, OperationFilterContext context)
    {
        var endpointMetadata = context.ApiDescription.ActionDescriptor.EndpointMetadata;

        var hasAuthorize = endpointMetadata.OfType<IAuthorizeData>().Any()
                           || context.MethodInfo.GetCustomAttributes(true).OfType<IAuthorizeData>().Any()
                           || context.MethodInfo.DeclaringType?.GetCustomAttributes(true).OfType<IAuthorizeData>().Any() == true;

        var allowAnonymous = endpointMetadata.OfType<IAllowAnonymous>().Any()
                             || context.MethodInfo.GetCustomAttributes(true).OfType<IAllowAnonymous>().Any();

        if (!hasAuthorize || allowAnonymous)
        {
            return;
        }

        operation.Security =
        [
            new OpenApiSecurityRequirement
            {
                [
                    new OpenApiSecurityScheme
                    {
                        Reference = new OpenApiReference
                        {
                            Type = ReferenceType.SecurityScheme,
                            Id = "Bearer"
                        }
                    }
                ] = Array.Empty<string>()
            }
        ];
    }
}
