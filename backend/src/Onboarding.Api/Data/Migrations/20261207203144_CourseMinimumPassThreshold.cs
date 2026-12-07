using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Onboarding.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class CourseMinimumPassThreshold : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "ck_courses_threshold",
                table: "courses");

            // Karta zlecenia: zaświadczenie tylko przy wyniku co najmniej 80% – niższe progi podnosimy do minimum.
            migrationBuilder.Sql("UPDATE courses SET pass_threshold_percent = 80 WHERE pass_threshold_percent < 80;");

            migrationBuilder.AddCheckConstraint(
                name: "ck_courses_threshold",
                table: "courses",
                sql: "pass_threshold_percent BETWEEN 80 AND 100");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "ck_courses_threshold",
                table: "courses");

            migrationBuilder.AddCheckConstraint(
                name: "ck_courses_threshold",
                table: "courses",
                sql: "pass_threshold_percent BETWEEN 1 AND 100");
        }
    }
}
