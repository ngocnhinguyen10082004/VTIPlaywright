# OrangeHRM Automation Testing — Playwright Framework

Khóa luận tốt nghiệp: Nguyễn Thị Ngọc Nhi
Framework: Playwright + TypeScript | Mô hình: Page Object Model | Test Data: Data-Driven (CSV) | CI/CD: GitHub Actions

---

## Mục lục

1. [Tổng quan dự án](#1-tổng-quan-dự-án)
2. [Yêu cầu cài đặt](#2-yêu-cầu-cài-đặt)
3. [Cài đặt môi trường local](#3-cài-đặt-môi-trường-local)
4. [Chạy OrangeHRM bằng Docker](#4-chạy-orangehrm-bằng-docker)
5. [Chạy test trên local](#5-chạy-test-trên-local)
6. [Xem báo cáo test](#6-xem-báo-cáo-test)
7. [Thiết lập CI/CD với GitHub Actions](#7-thiết-lập-cicd-với-github-actions-làm-1-lần)
8. [Xem kết quả CI/CD trên GitHub](#8-xem-kết-quả-cicd-trên-github)
9. [Thêm test mới và đẩy lên GitHub](#9-thêm-test-mới-và-đẩy-lên-github)
10. [Cấu trúc thư mục](#10-cấu-trúc-thư-mục)
11. [Danh sách Test Cases](#11-danh-sách-test-cases)

---

## 1. Tổng quan dự án

Project xây dựng bộ automation test cho 4 chức năng trong module **PIM (Personnel Information Management)** của hệ thống OrangeHRM.

**Kỹ thuật kiểm thử được áp dụng:**

| Kỹ thuật                 | Mô tả                                                     |
| ------------------------ | --------------------------------------------------------- |
| Equivalence Partitioning | Phân vùng tương đương cho các trường nhập liệu            |
| Boundary Value Analysis  | Kiểm tra biên kích thước file upload (500KB / 1MB / >1MB) |
| Negative Testing         | Nhập sai định dạng, sai thông tin xác thực                |
| State Transition Testing | Toggle Enabled/Disabled, toggle Contract Details          |
| Decision Table Testing   | Kết hợp nhiều tiêu chí tìm kiếm                           |
| End-to-End Testing       | Tạo nhân viên → đăng nhập → xác nhận trạng thái           |

---

## 2. Yêu cầu cài đặt

| Công cụ        | Phiên bản    | Ghi chú                          |
| -------------- | ------------ | -------------------------------- |
| Node.js        | 18.x trở lên | [nodejs.org](https://nodejs.org) |
| npm            | 9.x trở lên  | Đi kèm với Node.js               |
| Docker Desktop | Bất kỳ       | Để chạy OrangeHRM                |
| Git            | Bất kỳ       | Để clone và push code            |
| Java JDK       | 8 trở lên    | Bắt buộc nếu dùng Allure CLI     |

---

## 3. Cài đặt môi trường local

### Bước 1 — Clone project

```bash
git clone https://github.com/ngocnhinguyen10082004/orangehrm-playwright-automation.git
cd orangehrm-playwright-automation
```

### Bước 2 — Cài Node dependencies

```bash
npm install
```

### Bước 3 — Cài Playwright browsers

```bash
npx playwright install chromium
```

### Bước 4 — Tạo file `.env`

Tạo file `.env` tại thư mục gốc:

```env
BASE_URL=http://localhost:8080
ADMIN_USER=orange
ADMIN_PASSWORD=Nhi12345678900@
TEST_USER=nhinhi
TEST_PASSWORD=Nhi12345678900@
```

> File `.env` đã được thêm vào `.gitignore` — sẽ không bị commit lên GitHub.

### Bước 5 — Cài Allure CLI (nếu muốn xem Allure Report)

```bash
# Dùng Scoop (Windows)
scoop install allure

# Kiểm tra
allure --version
```

---

## 4. Chạy OrangeHRM bằng Docker

### Khởi động

```bash
docker compose up -d
```

Lần đầu chạy sẽ tải image về (~5-10 phút). Các lần sau nhanh hơn.

### Kiểm tra trạng thái

```bash
docker compose ps
```

Mở trình duyệt vào `http://localhost:8080` — đăng nhập với `orange` / `Nhi12345678900@`.

### Tắt containers

```bash
docker compose down
```

### Tắt và xóa toàn bộ data (reset về trạng thái ban đầu)

```bash
docker compose down -v
```

---

## 5. Chạy test trên local

> OrangeHRM phải đang chạy (`docker compose up -d`) trước khi chạy test.

### Chạy tất cả test

```bash
npm test
```

### Chạy theo module

```bash
npm run test:auth        # Chỉ test đăng nhập/đăng xuất
npm run test:employee    # Chỉ test quản lý nhân viên
```

### Chạy một file test cụ thể

```bash
npx playwright test tests/employee/add-employee.spec.ts
npx playwright test tests/employee/update-employee.spec.ts
npx playwright test tests/employee/search-sort-delete.spec.ts
npx playwright test tests/auth/system-authentication.spec.ts
```

### Chạy một test case theo TC ID

```bash
npx playwright test --grep "AE031"
npx playwright test --grep "EL013"
npx playwright test --grep "LG008"
```

### Chạy với giao diện trực quan

```bash
npm run test:ui        # Mở Playwright UI Mode
npm run test:headed    # Hiện trình duyệt khi chạy
npm run test:debug     # Chạy từng bước để debug
```

---

## 6. Xem báo cáo test

### Playwright HTML Report

```bash
npm test                # Chạy test trước
npm run report          # Mở report
```

### Allure Report

```bash
npm test                    # Chạy test trước
npm run allure:serve        # Xem trực tiếp (không cần tạo trước)

# Hoặc tạo rồi mở
npm run allure:generate
npm run allure:open
```

---

## 7. Thiết lập CI/CD với GitHub Actions (làm 1 lần)

Phần này chỉ cần thực hiện **một lần duy nhất** khi setup lần đầu.

### Bước 1 — Export database và config từ local

OrangeHRM phải đang chạy. Chạy 2 lệnh sau:

```bash
# Export database (dump bên trong container để tránh lỗi encoding)
docker exec orangehrm_db bash -c "mysqldump -uroot -proot123 --single-transaction orangehrm > /tmp/seed.sql"
docker cp orangehrm_db:/tmp/seed.sql setup/orangehrm_seed.sql

# Export config file của OrangeHRM (để CI/CD bypass Installation Wizard)
docker cp orangehrm:/var/www/html/lib/confs/Conf.php setup/Conf.php
```

Kiểm tra kết quả — thư mục `setup/` phải có đủ 2 file:

`setup/
  ├── Conf.ph
  ├── orangehrm_seed.sql
  └── README.md`

### Bước 2 — Push code lên GitHub

```bash
git add .
git commit -m "init: OrangeHRM Playwright automation with CI/CD"
git push -u origin main
```

### Bước 3 — CI/CD tự động chạy

Ngay sau khi push, GitHub Actions tự kích hoạt. Xem tại tab **Actions** trên GitHub.

### Cách CI/CD hoạt động

Push code lên main
│
▼
GitHub Actions tạo Ubuntu VM mới
│
├── Checkout code
├── Cài Node.js + npm ci (cache node_modules)
├── Cài Playwright chromium (cache browsers)
├── Start MySQL container
├── Đợi MySQL sẵn sàng
├── Import orangehrm_seed.sql (bypass Installation Wizard)
├── Start OrangeHRM container
├── Đợi http://localhost:8080 phản hồi
├── Chạy toàn bộ Playwright tests
└── Upload artifacts: playwright-report + allure-results

### Khi nào cần export lại database?

| Tình huống                           | Cần export lại? |
| ------------------------------------ | --------------- |
| Thêm / sửa test case                 | Không           |
| Thêm file CSV test data              | Không           |
| Đổi password admin OrangeHRM         | Có              |
| Cài thêm module/plugin OrangeHRM     | Có              |
| Thay đổi cấu hình hệ thống OrangeHRM | Có              |

Nếu cần export lại:

```bash
docker exec orangehrm_db bash -c "mysqldump -uroot -proot123 --single-transaction orangehrm > /tmp/seed.sql"
docker cp orangehrm_db:/tmp/seed.sql setup/orangehrm_seed.sql

git add setup/orangehrm_seed.sql
git commit -m "chore: update OrangeHRM seed data"
git push
```

---

## 8. Xem kết quả CI/CD trên GitHub

### Xem trạng thái pipeline

Vào repo GitHub → tab **Actions**

| Biểu tượng      | Ý nghĩa                        |
| --------------- | ------------------------------ |
| Vòng tròn vàng  | Đang chạy                      |
| Dấu tích xanh ✓ | Tất cả tests pass              |
| Dấu X đỏ ✗      | Có test fail hoặc lỗi pipeline |

### Xem log chi tiết từng step

Click vào lần chạy → Click vào job **test** → Click từng step để xem log.

### Tải báo cáo test

Sau khi pipeline chạy xong → cuộn xuống cuối trang → phần **Artifacts**:

| Artifact            | Cách xem                                                   |
| ------------------- | ---------------------------------------------------------- |
| `playwright-report` | Tải về → giải nén → mở `index.html`                        |
| `allure-results`    | Tải về → giải nén → chạy `allure serve .` trong thư mục đó |

> Artifacts được lưu **30 ngày** (playwright-report) và **7 ngày** (allure-results).

---

## 9. Thêm test mới và đẩy lên GitHub

### Quy trình chuẩn khi thêm chức năng mới

#### Bước 1 — Tạo file test mới

```bash
# Ví dụ thêm test cho chức năng Leave Management
tests/leave/add-leave.spec.ts
tests/leave/approve-leave.spec.ts
```

Đặt tên theo quy tắc: `tests/<module>/<ten-chuc-nang>.spec.ts`

#### Bước 2 — Thêm test data vào CSV (nếu dùng Data-Driven)

```bash
test-data/csv/Add_Leave.csv
```

Chỉ cần thêm dòng vào CSV — không cần sửa code:

```csv
AL001,Nhi Nguyen,2026-05-01,2026-05-03,Annual,Full Day,Success
AL002,Nhi Nguyen,2026-05-01,,Annual,Full Day,Error_EndDate
```

#### Bước 3 — Chạy thử trên local trước khi push

```bash
# Đảm bảo OrangeHRM đang chạy
docker compose up -d

# Chạy file test mới
npx playwright test tests/leave/add-leave.spec.ts

# Xem kết quả
npm run report
```

Chỉ push lên GitHub khi test đã **pass trên local**.

#### Bước 4 — Commit và push lên GitHub

```bash
# Xem thay đổi
git status

# Thêm các file mới/đã sửa
git add tests/leave/add-leave.spec.ts
git add test-data/csv/Add_Leave.csv

# Commit với message theo format chuẩn
git commit -m "feat: add leave management test cases"

# Push → CI/CD tự động chạy trên GitHub
git push
```

#### Bước 5 — Theo dõi CI/CD

Vào tab **Actions** trên GitHub để xem pipeline chạy với test mới.

---

### Format commit message chuẩn

`feat: thêm chức năng mới
fix: sửa lỗi test
chore: cập nhật config / dependencies
test: thêm / sửa test case
refactor: cải thiện code không thay đổi logic`

---

## 10. Cấu trúc thư mục

``
04_Playwright_Automation/
│
├── .github/
│ └── workflows/
│ └── playwright.yml # GitHub Actions CI/CD pipeline
│
├── src/
│ ├── config/
│ │ └── env.config.ts # Đọc biến môi trường từ .env
│ ├── fixtures/
│ │ ├── auth.fixture.ts # Fixture đã đăng nhập sẵn
│ │ └── base.fixture.ts # Fixture chưa đăng nhập
│ ├── helpers/
│ │ ├── csv.helper.ts # Đọc file CSV thành mảng
│ │ └── wait.helper.ts # Hàm chờ spinner, toast, autocomplete
│ └── pages/ # Page Object Models
│ ├── LoginPage.ts
│ ├── DashboardPage.ts
│ ├── AddEmployeePage.ts
│ ├── EmployeeListPage.ts
│ └── JobDetailsPage.ts
│
├── tests/
│ ├── auth/
│ │ └── system-authentication.spec.ts # LG001–LG009, SA005
│ └── employee/
│ ├── add-employee.spec.ts # AE001–AE037
│ ├── update-employee.spec.ts # EE001–EE017
│ └── search-sort-delete.spec.ts # EL001–EL036
│
├── test-data/
│ ├── csv/
│ │ ├── System_Authentication.csv
│ │ ├── Add_Employee.csv
│ │ ├── Update_Employee_Details.csv
│ │ └── Search_Sort_and_Delete_Employee.csv
│ └── upload-files/
│ ├── valid_avatar.png # 454KB — hợp lệ
│ ├── boundary_avatar.jpg # ~1MB — đúng biên BVA
│ ├── large_picture.jpg # 1.3MB — vượt giới hạn BVA
│ ├── internship_contract.pdf # Contract hợp lệ
│ └── diffencefile.cpp # File sai định dạng
│
├── setup/
│ ├── orangehrm_seed.sql # Database dump dùng cho CI/CD
│ ├── Conf.php # OrangeHRM config dùng cho CI/CD
│ └── README.md # Hướng dẫn export
│
├── docker-compose.yml # Dùng khi chạy local
├── docker-compose.ci.yml # Dùng khi CI/CD chạy trên GitHub
├── playwright.config.ts
├── tsconfig.json
├── package.json
├── .env # Biến môi trường (không commit)
├── .gitignore
└── README.md

````

---

## 11. Danh sách Test Cases

### System Authentication — `LG001–LG009, SA005` (9 TCs)

| TC ID | Mô tả                                   | Kỹ thuật         |
| ----- | --------------------------------------- | ---------------- |
| LG001 | Để trống Username, click Login          | EP / Negative    |
| LG002 | Nhập Username sai, click Login          | Negative         |
| LG003 | Để trống Password, click Login          | EP / Negative    |
| LG004 | Nhập Password sai, click Login          | Negative         |
| LG006 | Để trống cả Username lẫn Password       | EP / Negative    |
| LG007 | Password đúng nhưng sai chữ hoa/thường  | Negative         |
| LG008 | Đăng nhập sai 5 lần liên tiếp (lockout) | Error Guessing   |
| LG009 | Nhấn Back sau khi Logout                | State Transition |
| SA005 | Đăng nhập thành công → Đăng xuất        | Positive / E2E   |

### Add Employee — `AE001–AE037` (37 TCs)

| Nhóm                   | TC IDs      | Kỹ thuật            |
| ---------------------- | ----------- | ------------------- |
| First Name validation  | AE002–AE004 | EP                  |
| Middle Name validation | AE006–AE007 | EP                  |
| Last Name validation   | AE008–AE010 | EP                  |
| Employee ID validation | AE011–AE014 | EP + Error Guessing |
| Avatar upload          | AE015–AE018 | BVA + Negative      |
| Login Details          | AE019–AE022 | EP + Error Guessing |
| Password strength      | AE023–AE027 | State Transition    |
| Confirm Password       | AE028–AE029 | Negative            |
| E2E flow               | AE031–AE032 | E2E                 |
| Max-length First Name  | AE033       | BVA (51 chars)      |
| Min-length password    | AE034       | BVA (<8 chars)      |

### Update Employee — `EE001–EE017` (18 TCs)

| Nhóm                        | TC IDs      | Kỹ thuật         |
| --------------------------- | ----------- | ---------------- |
| Cập nhật thành công         | EE001       | Positive         |
| Joined Date sai format      | EE002       | Negative         |
| Toggle Contract hiện fields | EE003       | State Transition |
| Contract Date lỗi           | EE005–EE009 | Negative + BVA   |
| Contract File lỗi           | EE010–EE011 | BVA + Negative   |
| Cancel không lưu            | EE016       | UI               |

### Search, Sort & Delete — `EL001–EL036` (36 TCs)

| Nhóm                                | TC IDs             | Kỹ thuật         |
| ----------------------------------- | ------------------ | ---------------- |
| Search theo tên                     | EL001–EL003        | EP               |
| Search theo Status / Job / Sub Unit | EL004–EL009        | Decision Table   |
| Combined search                     | EL010–EL011        | Decision Table   |
| Sort 6 cột × 2 chiều                | EL013–EL024        | Positive         |
| Delete popup / Cancel / Confirm     | EL026–EL027, EL034 | State Transition |
| Select All + Pagination             | EL032–EL033        | UI               |

---

## Tóm tắt lệnh thường dùng

```bash
# Khởi động OrangeHRM
docker compose up -d

# Cài dependencies
npm install

# Chạy tất cả test
npm test

# Chạy test cụ thể
npx playwright test tests/employee/add-employee.spec.ts

# Chạy theo TC ID
npx playwright test --grep "AE031"

# Xem HTML report
npm run report

# Xem Allure report
npm run allure:serve

# Push code mới → CI/CD tự chạy
git add .
git commit -m "feat: mô tả thay đổi"
git push
````
