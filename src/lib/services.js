import { db, storage } from "../firebase/config";
import { 
  collection, doc, setDoc, getDocs, getDoc, 
  serverTimestamp, runTransaction, query, orderBy, 
  addDoc
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

// 1. 팀 생성 및 완벽한 중복 방지 추첨 번호 발급
export async function createTeam(teamName) {
  // 1-999 번호 중 랜덤으로 하나를 선택하고, Transaction으로 중복 검사
  let drawNumber = null;
  let attempts = 0;
  const maxAttempts = 50;

  while (drawNumber === null && attempts < maxAttempts) {
    attempts++;
    const rand = Math.floor(Math.random() * 999) + 1;
    const numRef = doc(db, "drawNumbers", String(rand));
    
    try {
      await runTransaction(db, async (transaction) => {
        const numDoc = await transaction.get(numRef);
        if (numDoc.exists()) {
          throw new Error("Number already used"); // 재시도
        }
        transaction.set(numRef, { used: true, teamName });
      });
      drawNumber = rand; // 성공 시 루프 탈출
    } catch (e) {
      // 이미 사용된 번호이거나 충돌 발생, 다시 시도
    }
  }

  if (drawNumber === null) {
    throw new Error("사용 가능한 추첨 번호가 없습니다.");
  }

  // teams 컬렉션에 팀 정보 저장
  const teamRef = doc(collection(db, "teams"));
  await setDoc(teamRef, {
    teamName,
    drawNumber,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  return { teamId: teamRef.id, drawNumber, teamName };
}

// 2. 팀 정보 조회
export async function getTeam(teamId) {
  const docRef = doc(db, "teams", teamId);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return { id: docSnap.id, ...docSnap.data() };
  }
  return null;
}

// 3. 미션 사진 제출 (업로드 & Firestore 저장)
export async function submitMissionPhoto(teamId, placeNumber, placeName, file) {
  // Storage 업로드
  const storagePath = `mission-photos/${teamId}/place-${placeNumber}.jpg`;
  const storageRef = ref(storage, storagePath);
  
  await uploadBytes(storageRef, file);
  const photoUrl = await getDownloadURL(storageRef);

  // Firestore 메타데이터 저장
  const missionRef = doc(db, "teams", teamId, "missions", String(placeNumber));
  await setDoc(missionRef, {
    missionId: missionRef.id,
    placeNumber,
    placeName,
    photoUrl,
    storagePath,
    submittedAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  // teams 문서의 updatedAt 갱신
  await setDoc(doc(db, "teams", teamId), {
    updatedAt: serverTimestamp()
  }, { merge: true });

  return photoUrl;
}

// 4. 특정 팀의 미션 목록 조회
export async function getTeamMissions(teamId) {
  const q = query(collection(db, "teams", teamId, "missions"), orderBy("placeNumber", "asc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => doc.data());
}

// 5. [관리자] 모든 팀 및 미션 진행 상황 조회
export async function getAllTeams() {
  const teamsSnap = await getDocs(query(collection(db, "teams"), orderBy("createdAt", "desc")));
  const teams = [];
  
  for (const teamDoc of teamsSnap.docs) {
    const teamData = teamDoc.data();
    // 미션 개수 조회
    const missionsSnap = await getDocs(collection(db, "teams", teamDoc.id, "missions"));
    teams.push({
      id: teamDoc.id,
      ...teamData,
      submittedCount: missionsSnap.size,
      missions: missionsSnap.docs.map(m => m.data())
    });
  }
  return teams;
}

// 6. [관리자] 랜덤 추첨 실행
export async function pickWinner(teams) {
  // 이미 당첨된 팀 ID 조회
  const winnersSnap = await getDocs(collection(db, "winners"));
  const winnerIds = winnersSnap.docs.map(doc => doc.data().teamId);

  const availableTeams = teams.filter(t => !winnerIds.includes(t.id));
  if (availableTeams.length === 0) return null;

  const randomIndex = Math.floor(Math.random() * availableTeams.length);
  const selectedTeam = availableTeams[randomIndex];

  // 당첨 기록 저장
  await addDoc(collection(db, "winners"), {
    teamId: selectedTeam.id,
    teamName: selectedTeam.teamName,
    drawNumber: selectedTeam.drawNumber,
    selectedAt: serverTimestamp()
  });

  return selectedTeam;
}
