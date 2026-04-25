# CI Setup - One-time Export (Làm 1 lần duy nhất)

Thư mục này chứa 2 file cần export từ local trước khi chạy CI/CD lần đầu.
Sau khi export, commit cả 2 file lên GitHub.

## Bước 1 — Export MySQL database

```bash
docker exec orangehrm_db mysqldump -uroot -proot123 --single-transaction orangehrm > setup/orangehrm_seed.sql
```

File `orangehrm_seed.sql` chứa toàn bộ schema + data của OrangeHRM sau khi cài đặt xong
(bao gồm admin user, cấu hình hệ thống). CI sẽ dùng file này để bypass Installation Wizard.

## Bước 2 — Export OrangeHRM config

```bash
docker cp orangehrm:/var/www/html/lib/confs/Conf.php setup/Conf.php
```

File `Conf.php` chứa thông tin kết nối database. OrangeHRM sẽ skip installer nếu file này tồn tại.

## Bước 3 — Commit lên GitHub

```bash
git add setup/orangehrm_seed.sql setup/Conf.php
git commit -m "ci: add OrangeHRM seed data for CI"
git push
```

## Cần export lại khi nào?

- Khi thay đổi cấu hình OrangeHRM (cài plugin, đổi settings hệ thống)
- Khi đổi password admin
- KHÔNG cần export lại khi chỉ thêm/sửa/xóa employee trong tests (vì tests tự quản lý data)