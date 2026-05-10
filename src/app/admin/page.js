"use client";

import { useState, useEffect } from "react";
import { getAllTeams, pickWinner } from "@/lib/services";
import styles from "./admin.module.css";

const PLACES = [
  "교회 입구", "둘레길 시작점", "쉼터", 
  "전망대", "포토존", "교회 도착점"
];

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [sortParam, setSortParam] = useState("createdAt"); // createdAt, drawNumber, submittedCount
  
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [winner, setWinner] = useState(null);

  useEffect(() => {
    const auth = localStorage.getItem("adminAuth");
    if (auth === process.env.NEXT_PUBLIC_ADMIN_PASSWORD) {
      setIsAuthenticated(true);
      fetchTeamsData();
    }
  }, []);

  const handleLogin = (e) => {
    e.preventDefault();
    if (password === process.env.NEXT_PUBLIC_ADMIN_PASSWORD) {
      localStorage.setItem("adminAuth", password);
      setIsAuthenticated(true);
      setLoginError("");
      fetchTeamsData();
    } else {
      setLoginError("비밀번호가 올바르지 않습니다");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("adminAuth");
    setIsAuthenticated(false);
    setTeams([]);
  };

  const fetchTeamsData = async () => {
    setLoading(true);
    try {
      const data = await getAllTeams();
      setTeams(data);
    } catch (error) {
      console.error(error);
      alert("데이터를 불러오는데 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const handleDraw = async () => {
    if (!window.confirm("랜덤 추첨을 진행하시겠습니까?")) return;
    try {
      const selected = await pickWinner(teams);
      if (selected) {
        setWinner(selected);
      } else {
        alert("추첨 가능한 팀이 없습니다. (모든 팀이 당첨되었거나 등록된 팀이 없음)");
      }
    } catch (error) {
      console.error(error);
      alert("추첨 중 오류가 발생했습니다.");
    }
  };

  if (!isAuthenticated) {
    return (
      <div className={styles.loginContainer}>
        <form className={styles.loginForm} onSubmit={handleLogin}>
          <h2>관리자 로그인</h2>
          {/* 보안 취약점 안내 주석: 환경변수 기반의 프론트엔드 인증은 완전한 보안을 보장하지 않습니다. 실제 운영 환경에서는 Firebase Authentication 또는 서버사이드 인증이 필요합니다. */}
          <input 
            type="password" 
            placeholder="비밀번호 입력"
            className={styles.input}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="submit" className={styles.loginBtn}>로그인</button>
          {loginError && <p className={styles.error}>{loginError}</p>}
        </form>
      </div>
    );
  }

  const filteredTeams = teams
    .filter(t => t.teamName.includes(search))
    .sort((a, b) => {
      if (sortParam === "drawNumber") return a.drawNumber - b.drawNumber;
      if (sortParam === "submittedCount") return b.submittedCount - a.submittedCount;
      return b.createdAt.toMillis() - a.createdAt.toMillis();
    });

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>관리자 대시보드</h1>
        <button className={styles.logoutBtn} onClick={handleLogout}>로그아웃</button>
      </header>

      {winner && (
        <div className={styles.winnerBox}>
          <h2>🎉 당첨을 축하합니다! 🎉</h2>
          <p style={{ fontSize: '1.5rem', margin: '1rem 0', fontWeight: 'bold' }}>
            [{winner.drawNumber}번] {winner.teamName}
          </p>
          <button className={styles.logoutBtn} onClick={() => setWinner(null)}>닫기</button>
        </div>
      )}

      <div className={styles.controls}>
        <input 
          type="text" 
          placeholder="팀명 검색..." 
          className={styles.searchInput}
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select 
          className={styles.select}
          value={sortParam}
          onChange={e => setSortParam(e.target.value)}
        >
          <option value="createdAt">최신순</option>
          <option value="drawNumber">추첨 번호순</option>
          <option value="submittedCount">제출 완료 개수순</option>
        </select>
        <button className={styles.drawBtn} onClick={handleDraw}>
          랜덤 추첨하기 🎁
        </button>
        <button className={styles.drawBtn} onClick={fetchTeamsData} style={{background: '#64748b'}}>
          새로고침
        </button>
      </div>

      <div className={styles.tableContainer}>
        {loading ? (
          <div style={{padding: '2rem', textAlign: 'center'}}>로딩 중...</div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>추첨 번호</th>
                <th>팀명</th>
                <th>제출 완료</th>
                <th>생성일시</th>
              </tr>
            </thead>
            <tbody>
              {filteredTeams.map(team => (
                <tr key={team.id} onClick={() => setSelectedTeam(team)}>
                  <td>{team.drawNumber}</td>
                  <td>{team.teamName}</td>
                  <td>{team.submittedCount} / 6</td>
                  <td>{new Date(team.createdAt.toDate()).toLocaleString()}</td>
                </tr>
              ))}
              {filteredTeams.length === 0 && (
                <tr><td colSpan="4" style={{textAlign: 'center'}}>등록된 팀이 없습니다.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {selectedTeam && (
        <div className={styles.modalOverlay} onClick={() => setSelectedTeam(null)}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>[{selectedTeam.drawNumber}] {selectedTeam.teamName} 미션 현황</h2>
              <button className={styles.closeBtn} onClick={() => setSelectedTeam(null)}>✕</button>
            </div>
            <div className={styles.photoGrid}>
              {PLACES.map((placeName, idx) => {
                const placeNumber = idx + 1;
                const mission = selectedTeam.missions.find(m => m.placeNumber === placeNumber);
                
                return (
                  <div key={placeNumber} className={styles.photoItem}>
                    {mission ? (
                      <img src={mission.photoUrl} alt={placeName} className={styles.photoImg} />
                    ) : (
                      <div className={styles.noPhoto}>미제출</div>
                    )}
                    <p style={{fontWeight: 'bold'}}>{placeNumber}. {placeName}</p>
                    {mission && (
                      <p style={{fontSize: '0.8rem', color: '#64748b'}}>
                        {new Date(mission.submittedAt.toDate()).toLocaleTimeString()}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
