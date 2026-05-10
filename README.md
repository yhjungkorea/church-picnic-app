# 교회 봄소풍 미션 앱

이 프로젝트는 교회 봄소풍 행사에서 팀별 미션 사진을 제출하고 관리하기 위해 개발된 Next.js 기반 웹 애플리케이션입니다.

## 주요 기능

1. **팀 등록 및 랜덤 번호 부여**: 1~999 사이의 중복 없는 고유 추첨 번호를 발급받아 팀 등록.
2. **미션 사진 촬영 및 제출**: 모바일 환경 최적화. 지정된 6개 장소에서 사진 촬영 및 업로드.
3. **제출 현황 파악**: 각 장소별 사진 제출 상태 및 실시간 진행률 확인.
4. **관리자 기능**: 관리자 로그인, 전체 팀 진행 현황 조회, 사진 모달 뷰, 무작위 당첨자 추첨.

## 사용된 기술

- **프론트엔드**: Next.js (App Router), React, Vanilla CSS
- **백엔드/DB/스토리지**: Firebase (Firestore, Storage)

## 환경 변수 설정 (.env.local)

프로젝트 루트에 `.env.local` 파일을 생성하고 아래와 같이 Firebase 프로젝트 정보와 관리자 비밀번호를 입력합니다.

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
NEXT_PUBLIC_ADMIN_PASSWORD=원하는_관리자_비밀번호
```

## 로컬 실행 방법

1. 의존성 설치: `npm install`
2. 개발 서버 실행: `npm run dev`
3. 브라우저에서 `http://localhost:3000` 접속

## 배포 방법

Vercel을 이용한 배포를 권장합니다.
1. Vercel(https://vercel.com)에 로그인 후 GitHub 저장소를 연결합니다.
2. 위에서 설정한 `.env.local`의 환경 변수들을 Vercel 프로젝트 환경 변수(Environment Variables) 설정에 모두 추가합니다.
3. Deploy 버튼을 클릭하여 배포합니다.

## Firebase 설정 및 구조

### Firestore Database 구조

- **teams/{teamId}**: 팀 정보
  - `teamName`: string
  - `drawNumber`: number
  - `createdAt`: timestamp
  - `updatedAt`: timestamp
  - **missions/{placeNumber}** (하위 컬렉션): 미션 제출 정보
    - `missionId`: string
    - `placeNumber`: number
    - `placeName`: string
    - `photoUrl`: string
    - `storagePath`: string
    - `submittedAt`: timestamp
    - `updatedAt`: timestamp

- **drawNumbers/{number}**: 추첨 번호 중복 방지용 단일 컬렉션
  - `used`: boolean
  - `teamName`: string

- **winners/{winnerId}**: 랜덤 추첨 당첨 내역
  - `teamId`: string
  - `teamName`: string
  - `drawNumber`: number
  - `selectedAt`: timestamp

### Firebase Storage 구조

- `mission-photos/{teamId}/place-{placeNumber}.jpg`

### Firebase 보안 규칙 (Rules) 예시

**Firestore Rules (테스트 및 행사용)**
```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // 주의: 행사 진행용 느슨한 규칙입니다. 실제 프로덕션에서는 Firebase Auth를 통한 권한 제어가 필요합니다.
    match /{document=**} {
      allow read, write: if true; 
    }
  }
}
```

**Storage Rules (테스트 및 행사용)**
```text
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      // 용량 제한 및 이미지 타입 제한 예시
      allow read: if true;
      allow write: if request.resource.size < 10 * 1024 * 1024
                   && request.resource.contentType.matches('image/.*');
    }
  }
}
```
