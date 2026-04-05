-- ╔══════════════════════════════════════════════════════════════╗
-- ║          EduParkers - Supabase DB Schema                      ║
-- ║          Supabase SQL Editor에서 실행하세요                    ║
-- ╚══════════════════════════════════════════════════════════════╝

-- ─────────────────────────────────────────────
-- 1. 고등학교 리스트 테이블
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS high_schools (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  region TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 초기 고등학교 데이터 삽입
INSERT INTO high_schools (name, region) VALUES
  ('신목고등학교', '서울'),
  ('경기고등학교', '서울'),
  ('서울고등학교', '서울'),
  ('한성고등학교', '서울'),
  ('세화고등학교', '서울'),
  ('중동고등학교', '서울'),
  ('대원외국어고등학교', '서울'),
  ('한영외국어고등학교', '서울'),
  ('서울과학고등학교', '서울'),
  ('한성과학고등학교', '서울'),
  ('민족사관고등학교', '강원'),
  ('상산고등학교', '전북'),
  ('하나고등학교', '서울'),
  ('용인외국어고등학교', '경기'),
  ('대일외국어고등학교', '서울'),
  ('이화여자고등학교', '서울')
ON CONFLICT (name) DO NOTHING;

-- ─────────────────────────────────────────────
-- 2. 사용자 프로필 테이블 (Supabase Auth 연동)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  high_school_id INTEGER REFERENCES high_schools(id),
  high_school_name TEXT NOT NULL,
  email_verified BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- RLS 정책
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- ─────────────────────────────────────────────
-- 3. 과목 테이블
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS subjects (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  name_en TEXT,
  display_order INTEGER DEFAULT 0
);

INSERT INTO subjects (name, name_en, display_order) VALUES
  ('수학', 'Math', 1),
  ('영어', 'English', 2),
  ('과학탐구', 'Science', 3),
  ('사회탐구', 'Social', 4),
  ('한국사', 'History', 5),
  ('제2외국어/한문', 'Foreign', 6)
ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────
-- 4. 세부과목 테이블
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sub_subjects (
  id SERIAL PRIMARY KEY,
  subject_id INTEGER REFERENCES subjects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  display_order INTEGER DEFAULT 0
);

INSERT INTO sub_subjects (subject_id, name, display_order) VALUES
  (1, '확률과 통계', 1), (1, '미적분', 2), (1, '기하', 3),
  (2, '영어 I', 1), (2, '영어 II', 2),
  (3, '물리학 I', 1), (3, '화학 I', 2), (3, '생명과학 I', 3), (3, '지구과학 I', 4),
  (4, '생활과 윤리', 1), (4, '사회·문화', 2), (4, '한국지리', 3),
  (5, '한국사', 1),
  (6, '일본어', 1), (6, '중국어', 2), (6, '한문', 3)
ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────
-- 5. 시험지 테이블
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS exams (
  id SERIAL PRIMARY KEY,
  sub_subject_id INTEGER REFERENCES sub_subjects(id) ON DELETE CASCADE,
  year INTEGER NOT NULL,
  exam_type TEXT NOT NULL CHECK (exam_type IN ('MOCK_EXAM', 'CSAT')),
  month INTEGER,                    -- 6월, 9월 (모의고사), 11월 (수능)
  title TEXT NOT NULL,
  pdf_url TEXT,                     -- Supabase Storage URL
  time_limit INTEGER DEFAULT 100,   -- 분 단위
  total_questions INTEGER DEFAULT 30,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- RLS: 모든 인증 사용자가 시험지 목록 조회 가능
ALTER TABLE exams ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view exams"
  ON exams FOR SELECT
  TO authenticated
  USING (is_active = true);

-- ─────────────────────────────────────────────
-- 6. 문제 테이블
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS questions (
  id SERIAL PRIMARY KEY,
  exam_id INTEGER REFERENCES exams(id) ON DELETE CASCADE,
  question_number INTEGER NOT NULL,
  question_type TEXT NOT NULL CHECK (question_type IN ('multiple_choice', 'short_answer')),
  section TEXT NOT NULL DEFAULT '공통',  -- '공통', '선택'
  correct_answer TEXT NOT NULL,
  points INTEGER DEFAULT 2,
  UNIQUE (exam_id, question_number)
);

ALTER TABLE questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view questions"
  ON questions FOR SELECT
  TO authenticated
  USING (true);

-- ─────────────────────────────────────────────
-- 7. 사용자 답안 테이블
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_answers (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  exam_id INTEGER REFERENCES exams(id) ON DELETE CASCADE,
  question_number INTEGER NOT NULL,
  user_answer TEXT,
  is_correct BOOLEAN,
  submitted_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_id, exam_id, question_number)
);

ALTER TABLE user_answers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own answers"
  ON user_answers FOR ALL
  USING (auth.uid() = user_id);

-- ─────────────────────────────────────────────
-- 8. 시험 결과 테이블
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS exam_results (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  exam_id INTEGER REFERENCES exams(id) ON DELETE CASCADE,
  total_score INTEGER NOT NULL,
  total_questions INTEGER NOT NULL,
  correct_count INTEGER NOT NULL,
  wrong_count INTEGER NOT NULL,
  time_spent INTEGER,               -- 소요 시간 (초)
  submitted_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_id, exam_id, submitted_at)
);

ALTER TABLE exam_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own results"
  ON exam_results FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own results"
  ON exam_results FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- ─────────────────────────────────────────────
-- 9. 자동 프로필 생성 트리거
--    (회원가입 시 auth.users → profiles 자동 연동)
-- ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name, high_school_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', ''),
    COALESCE(NEW.raw_user_meta_data->>'high_school', '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ─────────────────────────────────────────────
-- 10. 유용한 뷰: 시험 결과 + 사용자 정보
-- ─────────────────────────────────────────────
CREATE OR REPLACE VIEW exam_results_detail AS
SELECT
  er.*,
  p.name AS user_name,
  p.high_school_name,
  e.title AS exam_title,
  e.year AS exam_year,
  e.exam_type,
  ss.name AS sub_subject_name,
  s.name AS subject_name
FROM exam_results er
JOIN profiles p ON er.user_id = p.id
JOIN exams e ON er.exam_id = e.id
JOIN sub_subjects ss ON e.sub_subject_id = ss.id
JOIN subjects s ON ss.subject_id = s.id;

-- ─────────────────────────────────────────────
-- 11. 샘플 시험 데이터 (미적분 2026 수능)
-- ─────────────────────────────────────────────
INSERT INTO exams (sub_subject_id, year, exam_type, month, title, time_limit) VALUES
  (2, 2026, 'MOCK_EXAM', 6, '2026학년도 미적분 6월 모의평가', 100),
  (2, 2026, 'MOCK_EXAM', 9, '2026학년도 미적분 9월 모의평가', 100),
  (2, 2026, 'CSAT', 11, '2026학년도 미적분 대학수학능력시험', 100),
  (2, 2025, 'MOCK_EXAM', 6, '2025학년도 미적분 6월 모의평가', 100),
  (2, 2025, 'MOCK_EXAM', 9, '2025학년도 미적분 9월 모의평가', 100),
  (2, 2025, 'CSAT', 11, '2025학년도 미적분 대학수학능력시험', 100);

-- 샘플 문제 데이터 (시험 ID 1에 대한 30문항)
DO $$
DECLARE
  i INTEGER;
BEGIN
  -- 공통 객관식 1~15
  FOR i IN 1..15 LOOP
    INSERT INTO questions (exam_id, question_number, question_type, section, correct_answer, points)
    VALUES (1, i, 'multiple_choice', '공통', (floor(random()*5)+1)::TEXT, CASE WHEN i <= 8 THEN 2 WHEN i <= 12 THEN 3 ELSE 4 END);
  END LOOP;
  -- 공통 단답형 16~22
  FOR i IN 16..22 LOOP
    INSERT INTO questions (exam_id, question_number, question_type, section, correct_answer, points)
    VALUES (1, i, 'short_answer', '공통', (floor(random()*80)+1)::TEXT, CASE WHEN i <= 19 THEN 3 ELSE 4 END);
  END LOOP;
  -- 선택 객관식 23~28
  FOR i IN 23..28 LOOP
    INSERT INTO questions (exam_id, question_number, question_type, section, correct_answer, points)
    VALUES (1, i, 'multiple_choice', '선택', (floor(random()*5)+1)::TEXT, CASE WHEN i <= 26 THEN 2 ELSE 3 END);
  END LOOP;
  -- 선택 단답형 29~30
  FOR i IN 29..30 LOOP
    INSERT INTO questions (exam_id, question_number, question_type, section, correct_answer, points)
    VALUES (1, i, 'short_answer', '선택', (floor(random()*99)+1)::TEXT, 4);
  END LOOP;
END $$;
