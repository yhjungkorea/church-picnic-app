"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createTeam } from "@/lib/services";
import styles from "./page.module.css";

export default function Home() {
  const [teamName, setTeamName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => {
    // 이미 팀이 등록되어 있다면 미션 페이지로 이동
    const existingTeamId = localStorage.getItem("teamId");
    if (existingTeamId) {
      router.push("/mission");
    }
  }, [router]);

  const handleStart = async (e) => {
    e.preventDefault();
    if (!teamName.trim()) {
      setError("팀명을 입력해주세요.");
      return;
    }

    try {
      setIsLoading(true);
      setError("");
      
      const { teamId } = await createTeam(teamName.trim());
      
      // 로컬 스토리지에 저장하여 새로고침 시에도 유지
      localStorage.setItem("teamId", teamId);
      
      router.push("/mission");
    } catch (err) {
      console.error(err);
      setError("팀 등록 중 오류가 발생했습니다. 네트워크 상태를 확인해주세요.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>🌱 봄소풍 미션</h1>
      <p className={styles.subtitle}>교회 주변 둘레길을 돌며 사진을 남겨보세요!</p>
      
      <form className={styles.form} onSubmit={handleStart}>
        <div className={styles.inputGroup}>
          <label htmlFor="teamName" className={styles.label}>팀명</label>
          <input 
            id="teamName"
            type="text" 
            className={styles.input}
            placeholder="예: 믿음 1조, 사랑셀"
            value={teamName}
            onChange={(e) => setTeamName(e.target.value)}
            disabled={isLoading}
          />
          {error && <p className={styles.error}>{error}</p>}
        </div>
        
        <button 
          type="submit" 
          className={styles.button}
          disabled={isLoading || !teamName.trim()}
        >
          {isLoading ? "등록 중..." : "시작하기"}
        </button>
      </form>
    </div>
  );
}
