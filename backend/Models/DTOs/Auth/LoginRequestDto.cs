using System.ComponentModel.DataAnnotations;

namespace PSite3.Models.DTOs.Auth;

public class LoginRequestDto
{
    [Required]
    public string UserName { get; set; } = null!;

    [Required]
    public string Password { get; set; } = null!;
}
