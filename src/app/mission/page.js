"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getTeam, getTeamMissions } from "@/lib/services";
import MissionCard from "@/components/MissionCard";
import styles from "./mission.module.css";

const PLACES = [
  "교회 입구",
  "둘레길 시작점",
  "쉼터",
  "전망대",
  "포토존",
  "교회 도착점"
];

export default function MissionPage() {
  const router = useRouter();
  const [teamData, setTeamData] = useState(null);
  const [missions, setMissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchData = useCallback(async () => {
    try {
      const teamId = localStorage.getItem("teamId");
      if (!teamId) {
        router.push("/");
        return;
      }

      const team = await getTeam(teamId);
      if (!team) {
        localStorage.removeItem("teamId");
        router.push("/");
        return;
      }

      const teamMissions = await getTeamMissions(teamId);
      setTeamData(team);
      setMissions(teamMissions);
    } catch (err) {
      console.error(err);
      setError("데이터를 불러오는 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) return <div className={styles.loading}>로딩 중...</div>;
  if (error) return <div className={styles.error}>{error}</div>;
  if (!teamData) return null;

  const submittedCount = missions.length;
  const isAllComplete = submittedCount === PLACES.length;

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.drawNumber}>추첨 번호: {teamData.drawNumber}</div>
        <h1 className={styles.teamName}>{teamData.teamName}</h1>
        <p className={styles.progress}>
          총 {PLACES.length}개 중 {submittedCount}개 제출 완료
        </p>
      </header>

      {isAllComplete && (
        <div className={styles.successMessage}>
          🎉 모든 미션 완료! 수고하셨습니다! 🎉
        </div>
      )}

      <div className={styles.missionList}>
        {PLACES.map((placeName, index) => {
          const placeNumber = index + 1;
          const missionData = missions.find(m => m.placeNumber === placeNumber);

          return (
            <MissionCard
              key={placeNumber}
              teamId={teamData.id}
              placeNumber={placeNumber}
              placeName={placeName}
              missionData={missionData}
              onUploadSuccess={fetchData} // 업로드 성공 시 데이터 재조회
            />
          );
        })}
      </div>
    </div>
  );
}
