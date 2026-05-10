"use client";

import { useState } from "react";
import { submitMissionPhoto } from "@/lib/services";
import styles from "./MissionCard.module.css";

export default function MissionCard({ teamId, placeNumber, placeName, missionData, onUploadSuccess }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(missionData?.photoUrl || null);
  const [isUploading, setIsUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const isSubmitted = !!missionData?.photoUrl;

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
      setMessage("");
      setError("");
    }
  };

  const handleSubmit = async () => {
    if (!file) return;

    setIsUploading(true);
    setMessage("업로드 중입니다...");
    setError("");

    try {
      const url = await submitMissionPhoto(teamId, placeNumber, placeName, file);
      setMessage("사진이 제출되었습니다!");
      setFile(null); // 초기화
      if (onUploadSuccess) onUploadSuccess();
    } catch (err) {
      console.error(err);
      setError("업로드에 실패했습니다. 다시 시도해주세요.");
      setMessage("");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span>{placeNumber}. {placeName}</span>
        <span className={`${styles.status} ${isSubmitted ? styles.done : styles.pending}`}>
          {isSubmitted ? "완료" : "미제출"}
        </span>
      </div>

      <div className={styles.body}>
        {preview ? (
          <img src={preview} alt={`${placeName} 미리보기`} className={styles.preview} />
        ) : (
          <div className={styles.placeholder}>사진이 없습니다</div>
        )}

        <div className={styles.actions}>
          <label className={`${styles.fileInputLabel} ${isSubmitted ? styles.retakeLabel : ''}`}>
            {isSubmitted ? "다시 찍기" : "사진 찍기 / 선택"}
            <input 
              type="file" 
              accept="image/*" 
              capture="environment" 
              className={styles.fileInput}
              onChange={handleFileChange}
              disabled={isUploading}
            />
          </label>

          {file && (
            <button 
              className={styles.submitBtn} 
              onClick={handleSubmit}
              disabled={isUploading}
            >
              제출하기
            </button>
          )}

          {message && <p className={styles.message}>{message}</p>}
          {error && <p className={styles.error}>{error}</p>}
        </div>
      </div>
    </div>
  );
}
