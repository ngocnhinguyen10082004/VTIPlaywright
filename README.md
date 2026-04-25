# OrangeHRM Automation Testing — Playwright Framework

Khóa luận tốt nghiệp: Nguyễn Thị Ngọc Nhi  
Framework: Playwright + TypeScript, Mô hình: Page Object Model, Test Data: Data-Driven (CSV)

## Tổng quan hệ thống

Project này xây dựng bộ automation test cho 4 chức năng trong module PIM (Personnel Information Management của hệ thống OrangeHRM
|
Các kỹ thuật kiểm thử được áp dụng

- **Equivalence Partitioning** — phân vùng tương đương cho các trường nhập liệu
- **Boundary Value Analysis** — kiểm tra biên kích thước file upload (500KB / 1MB / >1MB)
- **Negative Testing** — nhập sai định dạng, sai thông tin xác thực
- **State Transition Testing** — toggle Enabled/Disabled, toggle Contract Details
- **Decision Table Testing** — kết hợp nhiều tiêu chí tìm kiếm
- **End-to-End Testing** — tạo nhân viên → đăng nhập → xác nhận trạng thái

---

## Yêu cầu cài đặt

| Công cụ   | Phiên bản tối thiểu | Ghi chú                                |
| --------- | ------------------- | -------------------------------------- |
| Node.js   | 18.x trở lên        | [nodejs.org](https://nodejs.org)       |
| npm       | 9.x trở lên         | Đi kèm với Node.js                     |
| Java JDK  | 8 trở lên           | Bắt buộc nếu dùng Allure CLI           |
| Git       | Bất kỳ              | Để clone project                       |
| OrangeHRM | 5.x                 | Chạy local tại `http://localhost:8080` |

## Cài đặt & Cấu hình

### Bước 1 — Clone project

```bash
git clone https://github.com/<your-username>/04_Playwright_Automation.git
cd 04_Playwright_Automation
```

### Bước 2 — Cài Node dependencies

```bash
npm install
```

### Bước 3 — Cài Playwright browsers

```bash
npx playwright install
```

### Bước 4 — Cài Allure CLI

````bash
scoop install allure

Kiểm tra cài đặt:

```bash
allure --version
# Kết quả mong đợi: 2.x.x
````

### Bước 5 — Cấu hình biến môi trường

Tạo file `.env` tại thư mục gốc (hoặc chỉnh sửa file `.env` sẵn có):

```env
BASE_URL=http://localhost:8080
ADMIN_USER=orange
ADMIN_PASSWORD=Nhi12345678900@
TEST_USER=nhinhi
TEST_PASSWORD=Nhi12345678900@
```

## Cấu trúc thư mục

04_Playwright_Automation/
│
├── .github/
│ └── workflows/
│ └── playwright.yml # GitHub Actions CI/CD pipeline
│
├── src/ # Source code của framework
│ ├── config/
│ │ └── env.config.ts # Đọc và validate biến môi trường từ .env
│ │
│ ├── fixtures/
│ │ ├── auth.fixture.ts # Fixture đã đăng nhập Admin sẵn (authenticatedPage)
│ │ └── base.fixture.ts # Fixture chưa đăng nhập (raw page)
│ │
│ ├── helpers/
│ │ ├── csv.helper.ts # Đọc file CSV thành mảng 2 chiều
│ │ └── wait.helper.ts # Các hàm chờ: spinner, toast, autocomplete
│ │
│ └── pages/ # Page Object Models
│ ├── LoginPage.ts # Trang đăng nhập (54 dòng, 7 methods)
│ ├── DashboardPage.ts # Dashboard sau đăng nhập (22 dòng, 2 methods)
│ ├── AddEmployeePage.ts # Form thêm nhân viên (210 dòng, 23 methods)
│ ├── EmployeeListPage.ts # Danh sách nhân viên (416 dòng, 31 methods)
│ └── JobDetailsPage.ts # Tab Job Details của nhân viên (228 dòng, 21 methods)
│
├── tests/ # Test specs
│ ├── auth/
│ │ └── system-authentication.spec.ts # LG001–LG009, SA005 (8 TCs)
│ └── employee/
│ ├── add-employee.spec.ts # AE001–AE037 (37 TCs)
│ ├── update-employee.spec.ts # EE001–EE017 (17 TCs)
│ └── search-sort-delete.spec.ts # EL001–EL036 (36 TCs)
│
├── test-data/
│ ├── csv/ # Dữ liệu test theo từng spec
│ │ ├── System_Authentication.csv
│ │ ├── Add_Employee.csv
│ │ ├── Update_Employee_Details.csv
│ │ └── Search_Sort_and_Delete_Employee.csv
│ │
│ └── upload-files/ # File dùng trong test upload
│ ├── valid_avatar.png # Ảnh hợp lệ (454KB — trong giới hạn)
│ ├── boundary_avatar.jpg # Ảnh đúng biên 1MB (BVA)
│ ├── large_picture.jpg # Ảnh vượt giới hạn 1MB (BVA)
│ ├── internship_contract.pdf # File hợp lệ cho contract upload
│ ├── internship_contract.doc # File .doc để test format thay thế
│ └── diffencefile.cpp # File sai định dạng (negative test)
│
├── allure-results/ # Tự tạo sau khi chạy test (không commit)
├── allure-report/ # Tự tạo sau allure:generate (không commit)
├── playwright-report/ # Tự tạo sau khi chạy test (không commit)
│
├── .env # Biến môi trường (không commit)
├── .gitignore
├── playwright.config.ts # Cấu hình Playwright + reporters
├── tsconfig.json # Cấu hình TypeScript + path aliases
├── package.json # Dependencies và npm scripts
└── README.md # File này

---

## Kiến trúc Framework

## Cơ chế Data-Driven Testing

Mỗi file CSV tương ứng với một spec file. Mỗi dòng CSV là một test case:

CSV row ──► for (const [...] of readCSV(CSV_PATH))
└──► test(`${tcId}: ...`, async () => { ... })

Cột `ExpectedResult` trong CSV đóng vai trò **switch key** điều hướng logic assertion:

ExpectedResult = "Success" → kiểm tra navigate tới viewPersonalDetails
ExpectedResult = "Error_FirstName" → kiểm tra thông báo lỗi của field FirstName
ExpectedResult = "Avatar_Error" → kiểm tra lỗi upload file
ExpectedResult = "Password_Strength" → kiểm tra chip hiển thị độ mạnh password
ExpectedResult = "E2E_LoginSuccess" → tạo nhân viên → logout → đăng nhập lại

## Test Cases

### System Authentication — `LG001–LG009, SA005`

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

### Add Employee — `AE001–AE037`

| Nhóm                       | TC IDs      | Kỹ thuật               |
| -------------------------- | ----------- | ---------------------- |
| First Name validation      | AE002–AE004 | EP                     |
| Middle Name validation     | AE006–AE007 | EP                     |
| Last Name validation       | AE008–AE010 | EP                     |
| Employee ID validation     | AE011–AE014 | EP + Error Guessing    |
| Avatar upload              | AE015–AE018 | BVA + Negative         |
| Login Details              | AE019–AE022 | EP + Error Guessing    |
| Password strength          | AE023–AE027 | State Transition       |
| Confirm Password           | AE028–AE029 | Negative               |
| UI flow                    | AE030       | UI (Cancel reset form) |
| E2E flow                   | AE031–AE032 | E2E                    |
| Max-length First Name      | AE033       | BVA (51 chars)         |
| Min-length password        | AE034       | BVA (<8 chars)         |
| Add không tạo login        | AE035       | Positive               |
| Remove avatar              | AE036       | UI                     |
| Tên có ký tự hợp lệ (-, ') | AE037       | EP                     |

### Update Employee — `EE001–EE017`

| Nhóm                        | TC IDs             | Kỹ thuật         |
| --------------------------- | ------------------ | ---------------- |
| Cập nhật thành công         | EE001              | Positive         |
| Joined Date sai format      | EE002              | Negative         |
| Toggle Contract hiện fields | EE003              | State Transition |
| Save Contract với file      | EE004              | Positive         |
| Contract Start Date lỗi     | EE005, EE007       | Negative         |
| Contract End Date lỗi       | EE006, EE008–EE009 | Negative + BVA   |
| Contract File lỗi           | EE010–EE011        | BVA + Negative   |
| Save khi dropdown trống     | EE012              | EP               |
| Joined Date tương lai       | EE013              | Error Guessing   |
| Toggle OFF xóa data         | EE014              | State Transition |
| Chỉ Start Date              | EE015              | EP               |
| Cancel không lưu            | EE016              | UI               |
| File .doc hợp lệ            | EE017              | EP               |

### Search, Sort & Delete — `EL001–EL036`

| Nhóm                             | TC IDs      | Kỹ thuật         |
| -------------------------------- | ----------- | ---------------- |
| Search theo tên                  | EL001–EL003 | EP               |
| Search theo Status               | EL004–EL005 | Decision Table   |
| Search theo Job Title            | EL006–EL007 | Decision Table   |
| Search theo Sub Unit             | EL008–EL009 | Decision Table   |
| Combined search (4 tiêu chí)     | EL010–EL011 | Decision Table   |
| Reset search                     | EL012       | UI               |
| Sort 6 cột × 2 chiều (ASC/DESC)  | EL013–EL024 | Positive         |
| Edit icon navigate               | EL025       | UI               |
| Delete popup                     | EL026       | UI               |
| Delete Cancel                    | EL027       | State Transition |
| Search theo Employee ID          | EL028       | EP               |
| Search case-insensitive          | EL029       | Error Guessing   |
| Search kết hợp Sort              | EL030       | Combined         |
| Delete Selected ẩn khi chưa chọn | EL031       | UI               |
| Select All checkbox              | EL032       | UI               |
| Pagination                       | EL033       | UI               |
| Delete Confirm                   | EL034       | Positive         |

---

## Chạy Test

### Chạy toàn bộ

```bash
npm test
```

### Chạy theo browser

```bash
npm run test:chrome     # Chỉ Chromium
npm run test:firefox    # Chỉ Firefox
```

### Chạy theo module

```bash
npm run test:auth
npm run test:employee
```

### Chạy một spec cụ thể

```bash
npx playwright test tests/employee/add-employee.spec.ts
```

### Chạy một test case theo TC ID

```bash
npx playwright test --grep "AE031"
npx playwright test --grep "EL013"
```

### Chạy với giao diện trực quan

```bash
npm run test:ui
npm run test:headed
npm run test:debug
```

---

## Xem Report

### Playwright HTML Report

```bash
npm test
npm run report
```

### Allure Report

```bash
npm test
npm run allure:serve

npm run allure:generate
npm run allure:open
```

## Test Data

### Thêm test case mới

Chỉ cần thêm một dòng vào file CSV — **không cần chỉnh code**:

```csv
# Thêm vào Add_Employee.csv
AE038,Nhi,Ngoc,Nguyen,99938,,nhinhi_ae038,Nhi12345678900@,Nhi12345678900@,Enabled,Success,Successfully Saved
```

### Upload Files

| File                      | Kích thước | Dùng cho                     |
| ------------------------- | ---------- | ---------------------------- |
| `valid_avatar.png`        | 454 KB     | Avatar hợp lệ                |
| `boundary_avatar.jpg`     | ~1 MB      | BVA — đúng biên trên 1MB     |
| `large_picture.jpg`       | 1.3 MB     | BVA — vượt giới hạn 1MB      |
| `internship_contract.pdf` | 60 KB      | Contract file hợp lệ         |
| `internship_contract.doc` | 60 KB      | Contract file định dạng .doc |
| `diffencefile.cpp`        | 1.6 KB     | File sai định dạng           |

---

## CI/CD — GitHub Actions

Pipeline tự động chạy khi push lên `main`/`master` hoặc tạo Pull Request.

Sau khi chạy xong, HTML report được upload lên **GitHub Actions Artifacts** và lưu 30 ngày.

**Xem report từ GitHub:**

1. Vào tab **Actions** → chọn workflow run → kéo xuống **Artifacts**
2. Download `playwright-report` → giải nén → mở `index.html`
