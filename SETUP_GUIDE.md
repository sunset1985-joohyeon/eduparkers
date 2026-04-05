# EduParkers - 배포 가이드

## 📁 프로젝트 구조

```
eduparkers/
├── .env.local                 ← Supabase 키 설정 (★ 필수 수정)
├── package.json
├── next.config.js
├── tailwind.config.js
├── postcss.config.js
├── supabase-schema.sql        ← Supabase SQL Editor에서 실행
│
├── lib/
│   └── eduparker.js           ← Supabase 연결 + 모든 DB 함수
│
├── styles/
│   └── globals.css            ← 전역 스타일
│
└── pages/
    ├── _app.js
    ├── index.js               ← 메인 (시험 목록)
    ├── login.js               ← 로그인
    ├── signup.js              ← 회원가입
    └── exam/
        └── [id].js            ← 시험 응시 + OMR + 채점
```

---

## 🚀 1단계: Supabase 프로젝트 생성

### 1-1. Supabase 가입 및 프로젝트 생성
1. https://supabase.com 접속 → 회원가입
2. **New Project** 클릭
3. 프로젝트 이름: `eduparkers`
4. Database Password 설정 (메모해두세요)
5. Region: **Northeast Asia (Seoul)** 선택
6. **Create new project** 클릭

### 1-2. API 키 복사
1. 좌측 메뉴 → **Settings** → **API**
2. 아래 두 값을 복사:
   - **Project URL**: `https://xxxxxxxx.supabase.co`
   - **anon public key**: `eyJhbGciOi...` (긴 문자열)

### 1-3. DB 스키마 실행
1. 좌측 메뉴 → **SQL Editor**
2. **New query** 클릭
3. `supabase-schema.sql` 파일 내용을 전체 복사/붙여넣기
4. **Run** 클릭
5. 모든 테이블이 생성되었는지 좌측 **Table Editor**에서 확인:
   - `high_schools` (16개 레코드)
   - `profiles`
   - `subjects` (6개)
   - `sub_subjects` (16개)
   - `exams` (6개 샘플)
   - `questions` (30개 샘플)
   - `user_answers`
   - `exam_results`

### 1-4. 이메일 인증 설정
1. **Authentication** → **Email Templates**
2. **Confirm signup** 템플릿 수정 (선택):
   ```html
   <h2>EduParkers 이메일 인증</h2>
   <p>아래 링크를 클릭하여 이메일 인증을 완료해주세요.</p>
   <a href="{{ .ConfirmationURL }}">이메일 인증하기</a>
   ```
3. **Authentication** → **Settings** → **Email Auth**:
   - **Enable email confirmations**: ON
   - **Minimum password length**: 6

---

## 🖥️ 2단계: 로컬 개발 환경 설정

### 2-1. 사전 요구사항
- **Node.js 18+** 설치: https://nodejs.org
- **Git** 설치 (선택)

### 2-2. 프로젝트 설치
```bash
# 프로젝트 폴더로 이동
cd eduparkers

# 패키지 설치
npm install
```

### 2-3. 환경변수 설정 (★ 가장 중요)
`.env.local` 파일을 열고 1-2단계에서 복사한 값으로 수정:

```env
NEXT_PUBLIC_SUPABASE_URL=https://여기에-프로젝트-URL.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=여기에-anon-key-붙여넣기
```

### 2-4. 개발 서버 실행
```bash
npm run dev
```
브라우저에서 http://localhost:3000 접속 → 로그인 페이지가 보이면 성공!

---

## 🌐 3단계: 배포 (Vercel 추천)

### 방법 A: Vercel (가장 쉬움, 무료)

1. https://vercel.com 가입 (GitHub 연동 추천)
2. GitHub에 코드 푸시:
   ```bash
   git init
   git add .
   git commit -m "EduParkers 초기 버전"
   git remote add origin https://github.com/YOUR_USERNAME/eduparkers.git
   git push -u origin main
   ```
3. Vercel 대시보드 → **Add New Project** → GitHub 저장소 선택
4. **Environment Variables** 설정:
   | Key | Value |
   |-----|-------|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://xxx.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `eyJhbGciOi...` |
5. **Deploy** 클릭
6. 배포 완료 → `https://eduparkers.vercel.app` 같은 URL 생성

### 방법 B: 직접 서버 (VPS, AWS 등)
```bash
# 빌드
npm run build

# 프로덕션 실행
npm run start
```
PM2를 사용하면 안정적으로 운영 가능:
```bash
npm install -g pm2
pm2 start npm --name eduparkers -- start
pm2 save
pm2 startup
```

---

## 📄 4단계: 시험지 PDF 업로드

### 4-1. Supabase Storage 설정
1. Supabase → **Storage** → **New bucket**
2. Bucket 이름: `exam-papers`
3. **Public bucket**: ON (공개)
4. **Create bucket** 클릭

### 4-2. PDF 업로드
1. 버킷 안에서 **Upload files** → PDF 파일 선택
2. 업로드 후 파일 클릭 → **Get URL** 복사
3. URL 형식: `https://xxx.supabase.co/storage/v1/object/public/exam-papers/2026_csat_math.pdf`

### 4-3. 시험 데이터에 PDF URL 연결
Supabase **Table Editor** → `exams` 테이블 → 해당 행의 `pdf_url` 수정:
```
https://xxx.supabase.co/storage/v1/object/public/exam-papers/2026_csat_math.pdf
```
또는 SQL로:
```sql
UPDATE exams
SET pdf_url = 'https://xxx.supabase.co/storage/v1/object/public/exam-papers/2026_csat_math.pdf'
WHERE id = 1;
```

---

## 📝 5단계: 시험 & 문제 데이터 추가

### 새 시험 추가 (SQL)
```sql
-- 예: 2026 미적분 6월 모의평가
INSERT INTO exams (sub_subject_id, year, exam_type, month, title, time_limit)
VALUES (
  2,              -- sub_subjects 테이블에서 '미적분'의 id
  2026,
  'MOCK_EXAM',    -- 'MOCK_EXAM' 또는 'CSAT'
  6,
  '2026학년도 미적분
6월 모의평가',
  100             -- 시험 시간 (분)
);
```

### 문제 정답 추가 (SQL)
```sql
-- 방금 추가한 시험의 id가 7이라면:
INSERT INTO questions (exam_id, question_number, question_type, section, correct_answer, points) VALUES
  (7, 1, 'multiple_choice', '공통', '2', 2),
  (7, 2, 'multiple_choice', '공통', '4', 2),
  (7, 3, 'multiple_choice', '공통', '1', 2),
  -- ... 15번까지 객관식 ...
  (7, 16, 'short_answer', '공통', '42', 3),
  (7, 17, 'short_answer', '공통', '15', 3),
  -- ... 22번까지 단답형 ...
  (7, 23, 'multiple_choice', '선택', '3', 2),
  -- ... 28번까지 선택 객관식 ...
  (7, 29, 'short_answer', '선택', '88', 4),
  (7, 30, 'short_answer', '선택', '12', 4);
```

---

## 🔗 데이터 흐름 요약

```
사용자 브라우저
    │
    ├─ 회원가입 → signUp() → Supabase Auth + profiles 테이블
    │                        → 인증 이메일 자동 발송
    │
    ├─ 로그인   → signIn() → Supabase Auth → JWT 토큰 발급
    │
    ├─ 메인     → getSubjects()  → subjects + sub_subjects 조회
    │           → getExams()     → exams 테이블 조회
    │
    ├─ 시험응시 → getExamById()  → 시험 정보 + PDF URL
    │           → getQuestions() → 문제 목록 (정답 포함)
    │           → Timer 100분 시작
    │
    └─ 제출     → submitAnswers() → user_answers에 답안 저장
                                  → 정답 비교 → 채점
                                  → exam_results에 결과 저장
```

---

## ❓ FAQ

**Q: Supabase 무료 플랜으로 충분한가요?**
A: 네. 무료 플랜은 500MB DB + 1GB Storage + 50,000 MAU를 지원합니다.

**Q: 커스텀 도메인을 쓰고 싶어요.**
A: Vercel에서 Settings → Domains → `eduparkers.com` 같은 도메인을 추가하고 DNS를 설정하면 됩니다.

**Q: 관리자 페이지는 없나요?**
A: 현재 버전에는 없습니다. Supabase의 Table Editor를 관리자 도구로 사용하세요. 필요시 `/admin` 페이지를 추가로 만들 수 있습니다.

**Q: 이메일이 안 와요.**
A: Supabase 무료 플랜은 시간당 4개 이메일 제한이 있습니다. 프로덕션에서는 Authentication → Settings에서 Custom SMTP(SendGrid, Resend 등)를 설정하세요.
