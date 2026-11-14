using System.ComponentModel.DataAnnotations;

namespace PSite3.Models.DTOs.Users;

public class UpdateUserDto
{
    [Required]
    [StringLength(64, MinimumLength = 3)]
    public string UserName { get; set; } = null!;

    [Required]
    [EmailAddress]
    [StringLength(255)]
    public string Email { get; set; } = null!;

    [StringLength(128, MinimumLength = 8)]
    public string? Password { get; set; }

    [Required]
    [Range(0, int.MaxValue)]
    public int RoleId { get; set; }

    public bool IsActive { get; set; } = true;
}
