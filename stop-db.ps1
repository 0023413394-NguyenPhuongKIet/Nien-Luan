# Dừng PostgreSQL 16 Portable
$pgBin = "D:\PostgreSQL\pgsql\bin\pg_ctl.exe"
$pgData = "D:\PostgreSQL\data"

& $pgBin -D $pgData stop
