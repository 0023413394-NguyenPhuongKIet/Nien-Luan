# Khởi động PostgreSQL 16 Portable từ ổ D (không cần Docker)
$pgBin = "D:\PostgreSQL\pgsql\bin\pg_ctl.exe"
$pgData = "D:\PostgreSQL\data"
$pgLog = "D:\PostgreSQL\postgres.log"

if (-Not (Test-Path $pgBin)) {
    Write-Host "Không tìm thấy PostgreSQL tại D:\PostgreSQL" -ForegroundColor Red
    exit 1
}

& $pgBin -D $pgData -l $pgLog start
Write-Host "PostgreSQL đã sẵn sàng tại localhost:5432" -ForegroundColor Green
