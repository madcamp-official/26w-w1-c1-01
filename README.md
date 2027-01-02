# 26w-w1-c1-01

## 공통과제 I : 웹 기반 프로젝트 (2인 1팀)

**목적:** 공통 과제를 함께 수행하며 웹 개발의 전체 흐름을 빠르게 익히고 협업에 적응하기

**결과물:** 기획부터 배포까지 완료된 웹 서비스와 관련 문서 일체

---

## 팀원

| 이름 | 학교 | GitHub | 역할 |
|---|---|---|---|
| 팀원 1 | KAIST |  |  |
| 팀원 2 | 숙명여자대학교 |  |  |

---

## 기획안

- **주제:**머릿속에 떠오른 화면 및 동작을 전문 용어로 검색하고, 예시를 직접 조작하며 용어를 학습하고 AI 개발 프롬프트를 찾는 웹사이트
- **목적:**
- **핵심 기능:**
  -
  -
  -
- **예상 사용자:**개발을 공부하고 싶은 비전공자, 개임 개발자, 디자이너 등
- **팀원별 역할:**

### 개발 일정

| 날짜 | 목표 |
|---|---|
| Day 1 | 주제 선정 및 프로토타입 구현 |
| Day 2 |  |
| Day 3 |  |
| Day 4 |  |
| Day 5 |  |
| Day 6 |  |
| Day 7 |  |

---

## 기능 명세서

| 기능 | 설명 | 우선순위 |
|---|---|---|
| 용어 건의함 | 용어 이름이나 의미·동작으로 건의하고, 다른 사용자의 건의를 추천하고, 반영된 블록을 확인합니다. | 필수 |
|  |  | 필수 |
|  |  | 선택 |
|  |  | 선택 |

---

## IA 및 화면 설계서

### 서비스 구조 (IA)

<!-- Figma 링크 또는 이미지 첨부 -->

### 페이지별 화면 설계

| 페이지 | 주요 UI 요소 | 사용자 행동 | 비고 |
|---|---|---|---|
| 메인 |  |  |  |
|  |  |  |  |
|  |  |  |  |

---

## DB 스키마

[테이블 정의](backend/sql/wordbank.sql)는 MySQL 8.4 기준입니다. Google 로그인 시 `sub`로 사용자를 찾고 처음 로그인한 계정만 등록합니다. 이름, 이메일, 사진은 로그인 세션에서 읽습니다.

| 테이블 | 저장하는 데이터 |
|---|---|
| `users` | 내부 사용자 ID와 Google 계정 식별자 |
| `categories`, `term_groups`, `terms` | 분야, 필터, 용어와 검색 표현, 예시 프롬프트 |
| `user_bookmarks`, `user_term_progress` | 사용자별 북마크와 체험 완료 기록 |
| `saved_prompts`, `saved_prompt_items` | 이름을 붙여 저장한 최종 본문과 저장 당시의 용어별 문장 및 순서 |
| `suggestions` | 건의자, 공개 닉네임, 유형, 제목, 설명, 조회 수, 등록 시각, 반영된 블록과 반영 시각 |
| `suggestion_votes` | 건의별로 추천한 계정. 건의 ID와 사용자 ID가 복합 기본 키입니다. |

북마크와 체험 기록은 비로그인 상태에서는 브라우저에, 로그인 후에는 계정별로 DB에 보관합니다.

프롬프트 초안은 로그인 여부와 관계없이 새로고침하면 사라집니다. **로그인하고 저장**을 누르면 같은 탭에서 Google 로그인으로 이동합니다. 이때만 초안을 `sessionStorage`로 전달하며, 돌아오면 이름과 본문, 담은 용어와 순서를 복원하고 임시 데이터를 지웁니다. 로그인한 사용자가 **저장**을 눌러야 DB에 기록됩니다. 기존 DB의 `user_prompt_items` 테이블은 더 이상 읽거나 쓰지 않습니다.

**저장한 프롬프트**에서 항목을 열고 **+ 용어 추가**를 누르면 용어 페이지를 둘러보며 새 용어를 담을 수 있습니다. **편집으로 돌아가기**를 누르면 선택한 순서대로 본문 끝에 문장이 추가됩니다. **취소**하면 이번에 고른 용어만 제외됩니다. **저장**을 누르면 기존 저장본이 갱신되고, **작성 중** 탭의 초안은 그대로 유지됩니다.

## 용어 건의함

**건의함**에서 누구나 [건의 게시판](http://localhost:8080/#suggestions)과 [반영된 건의](http://localhost:8080/#applied)를 읽을 수 있습니다. 추천순, 조회순, 최신순으로 각각 정렬하며 동점이면 최근에 등록한 글이 먼저 나옵니다. 상세 글을 열 때마다 조회 수가 1씩 증가합니다.

로그인한 사용자는 **건의하기**에서 **용어 이름** 또는 **의미·동작**을 선택하고 공개 닉네임을 입력합니다. 다음 건의에는 직전 닉네임이 미리 채워집니다. 게시판과 블록에는 각 글을 올릴 때 입력한 닉네임이 표시됩니다. 다른 사용자의 미반영 건의 한 건에 한 번 추천할 수 있고 다시 누르면 추천을 취소합니다.

### 개발자가 건의를 반영하는 방법

1. `backend/.env`의 `SUGGESTION_ADMIN_EMAILS`에 개발자의 Google 이메일을 쉼표로 구분해 지정하고 서버를 재시작합니다. Google에서 이메일이 인증된 계정만 반영할 수 있습니다. 기본값은 비어 있으며 이때는 누구에게도 반영 권한이 없습니다.
2. 원하는 건의를 고르고 [용어 데이터](data/terms.js)와 해당 예시 코드에 블록을 추가한 뒤 기존 빌드 과정으로 배포합니다. 블록이 이미 있으면 바로 연결할 수 있습니다.
3. 개발자 계정으로 건의 상세 화면에서 해당 블록을 고르고 **반영하기**를 누릅니다. 추천 수와 관계없이 선택할 수 있습니다. 건의가 **반영된 건의** 탭으로 이동하고 추천이 마감됩니다. **블록 보기**를 누르면 건의자 닉네임이 붙은 블록이 열립니다.
4. 여러 건의를 하나의 블록에 연결할 수 있습니다. 잘못 연결한 경우 상세 화면에서 **반영 취소**를 누르면 해당 건의만 원래 게시판으로 돌아가고 기존 추천이 유지됩니다.

기존 DB는 기본 초기화 설정으로 서버를 시작하면 새 테이블 두 개가 생성됩니다. `DB_INIT_MODE=never`를 사용하는 경우 배포 전에 [스키마](backend/sql/wordbank.sql)의 `suggestions`와 `suggestion_votes` 생성문을 순서대로 실행하세요.

## API 문서

기본 경로는 `/api/v1`입니다. 용어 ID는 `button`, `glass` 같은 문자열입니다. 검색은 `/terms`에서 읽은 목록에 기존 검색 알고리즘을 적용합니다.

| 메서드 | 경로 | 기능 | 로그인 |
|---|---|---|---|
| GET | `/categories`, `/terms` | 분야 및 필터, 용어 목록 | 공개 |
| GET | `/users/me` | 내 Google 프로필 | 필요 |
| GET | `/auth/csrf` | CSRF 헤더 이름과 토큰 | 공개 |
| POST | `/auth/logout` | 로그아웃 | 필요 |
| GET | `/bookmarks`, `/progress` | 북마크, 체험 완료 용어 ID 목록 | 필요 |
| PUT, DELETE | `/bookmarks/{slug}` | 북마크 추가, 해제 | 필요 |
| PUT | `/progress/{slug}` | 체험 완료 | 필요 |
| DELETE | `/progress` | 체험 기록 초기화 | 필요 |
| GET, POST | `/prompts` | 저장한 목록 조회, 새 프롬프트 저장 | 필요 |
| GET, PUT, DELETE | `/prompts/{id}` | 저장한 프롬프트 조회, 수정, 삭제 | 필요 |
| GET | `/suggestions?status=open&sort=votes&page=0` | 건의 목록과 양쪽 게시판 글 수. 상태는 `open`, `applied`, 정렬은 `votes`, `views`, `latest` 중 선택하며 페이지당 15건입니다. | 공개 |
| POST | `/suggestions` | 건의 등록. `kind`는 `term` 또는 `meaning`, `title`은 100자, `nickname`은 20자, 선택 항목인 `details`는 2,000자까지입니다. | 필요 |
| POST | `/suggestions/{id}/views` | 조회 수를 올리고 상세 내용 반환 | 공개 |
| PUT, DELETE | `/suggestions/{id}/vote` | 추천, 추천 취소 | 필요 |
| PUT, DELETE | `/suggestions/{id}/application` | PUT 본문 `{"termId":"carousel"}`로 블록 연결, DELETE로 반영 취소 | 개발자 |

로그인 요청은 `/oauth2/authorization/google`에서 시작합니다. API 요청에 세션 쿠키를 포함하고 변경 요청에는 `/auth/csrf`에서 받은 `headerName`과 `token`을 헤더로 보냅니다. 사용자 ID는 로그인 세션에서 결정합니다.

**프롬프트 저장 예시**

`POST /api/v1/prompts`와 `PUT /api/v1/prompts/{id}`는 아래 형식의 JSON을 받습니다. 배열 순서가 담은 순서입니다.

```json
{
  "title": "로그인",
  "content": "반투명 유리 카드 안에 Google 로그인 버튼을 배치해 줘.",
  "items": [
    {"termId": "button", "promptText": "Google 로그인 버튼을 만들어 줘."},
    {"termId": "glass", "promptText": "카드에 글래스모피즘을 적용해 줘."}
  ]
}
```

---

## 배포 결과물

- **서비스 URL:**
- **시연 영상:** (선택)

### 실행 방법

로컬 개발에는 JDK 17, Node.js 18 이상, Docker Compose를 사용합니다. Gradle Wrapper가 포함돼 있습니다.

1. 저장소 루트에서 `cd backend`를 실행합니다. `.env`가 없을 때만 `cp .env.example .env`로 만듭니다.
2. `.env`에 `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `DB_USERNAME`, `DB_PASSWORD`, `DB_URL`을 채웁니다. Compose를 사용한다면 예시의 로컬 DB 주소를 유지하고 새 비밀번호를 지정합니다.
3. Google OAuth 클라이언트에 리디렉션 주소 `http://localhost:8080/login/oauth2/code/google`을 등록합니다.
4. 아래 명령을 `backend`에서 실행하고 [로컬 사이트](http://localhost:8080)를 엽니다. Spring Boot가 화면과 API를 함께 제공합니다.

```bash
docker compose up -d --wait mysql
./gradlew bootRun
```

- MySQL은 `127.0.0.1:13306`에서 동작하며 Docker 볼륨에 데이터를 유지합니다. `docker compose stop mysql`로 중지할 수 있습니다.
- 빌드 시 [초기 데이터 생성 스크립트](scripts/seed.cjs)가 [용어 데이터](data/terms.js)에서 SQL을 만듭니다. 앱 시작 시 없는 테이블과 항목만 추가합니다. 기존 테이블의 컬럼 변경은 별도 마이그레이션이 필요합니다.
- 기존 MySQL을 쓸 때는 Compose를 생략하고 해당 DB의 접속 정보와 JDBC 주소를 설정합니다. 이미 초기화한 환경에서는 `DB_INIT_MODE=never`로 시작 시 SQL 실행을 끌 수 있습니다.
- 별도 프론트엔드 개발 서버를 사용한다면 로그인 후 초안을 복원할 수 있도록 `FRONTEND_URL`을 로그인 전 화면과 같은 프로토콜, 호스트, 포트로 설정합니다. 사이트에는 `index.html`, `assets/`, `data/terms.js`만 공개합니다.
- `./gradlew test`는 H2에서 API 테스트를 실행합니다. `TEST_DB_URL`에 별도 테스트용 MySQL 주소를 지정하면 해당 DB에 스키마와 예시 데이터를 추가하고 테스트합니다.

### 기술 스택

| 분류 | 사용 기술 |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Spring Boot, Spring Security OAuth2, Spring Data JPA, JDBC |
| Database | MySQL 8.4 |

---

## 회고 문서

> [KPT 방법론 참고](https://velog.io/@habwa/%EB%8B%A8%EA%B8%B0-%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%ED%9A%8C%EA%B3%A0-KPT-%EB%B0%A9%EB%B2%95%EB%A1%A0)

### Keep — 잘 된 점, 다음에도 유지할 것

-
-
-

### Problem — 아쉬웠던 점, 개선이 필요한 것

-
-
-

### Try — 다음번에 시도해볼 것

-
-
-

### 팀원별 소감

**팀원 1:**

> 

**팀원 2:**

> 

---

## 참고 자료

- [SDD(스펙 주도 개발) 이해하기](https://news.hada.io/topic?id=21338)
- [Software Design Document Best Practices](https://www.atlassian.com/work-management/project-management/design-document)
- [IA 정보구조도 작성 방법](https://brunch.co.kr/@nyonyo/7)
- [기획자 화면설계서 작성법](https://brunch.co.kr/@soup/10)
- [Figma 와이어프레임 가이드](https://www.figma.com/ko-kr/resource-library/what-is-wireframing/)
- [무료 Figma 와이어프레임 키트](https://www.figma.com/ko-kr/templates/wireframe-kits/)
- [와이어프레임 실전](https://www.elancer.co.kr/blog/view?seq=164)
- [ERD/DB 설계 총정리](https://inpa.tistory.com/entry/DB-%F0%9F%93%9A-%EB%8D%B0%EC%9D%B4%ED%84%B0-%EB%AA%A8%EB%8D%B8%EB%A7%81-%EA%B0%9C%EB%85%90-ERD-%EB%8B%A4%EC%9D%B4%EC%96%B4%EA%B7%B8%EB%9E%A8)
- [API 명세서 작성 가이드라인](https://velog.io/@sebinChu/BackEnd-API-%EB%AA%85%EC%84%B8%EC%84%9C-%EC%9E%91%EC%84%B1-%EA%B0%80%EC%9D%B4%EB%93%9C-%EB%9D%BC%EC%9D%B8)
- [좋은 README 작성하는 방법](https://velog.io/@sabo/good-readme)
- [단기 프로젝트 회고 KPT 방법론](https://velog.io/@habwa/%EB%8B%A8%EA%B8%B0-%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%ED%9A%8C%EA%B3%A0-KPT-%EB%B0%A9%EB%B2%95%EB%A1%A0)
