import React, { useEffect, useRef, useState } from "react";

const alfatiha = [
  "بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ",
  "ٱلۡحَمۡدُ لِلَّهِ رَبِّ ٱلۡعَٰلَمِينَ",
  "ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ",
  "مَٰلِكِ يَوۡمِ ٱلدِّينِ",
  "إِيَّاكَ نَعۡبُدُ وَإِيَّاكَ نَسۡتَعِينُ",
  "ٱهۡدِنَا ٱلصِّرَٰطَ ٱلۡمُسۡتَقِيمَ",
  "صِرَٰطَ ٱلَّذِينَ أَنۡعَمۡتَ عَلَيۡهِمۡ غَيۡرِ ٱلۡمَغۡضُوبِ عَلَيۡهِمۡ وَلَا ٱلضَّآلِّينَ",
];

const API_KEY = "key_dGWr9YYP2u4Hjl7U8aldN";

function App() {
  const [data, setData] = useState({ chapterIndex: 1, verseIndex: 1, wordIndex: 1 });
  const [mistakes, setMistakes] = useState([]);
  const [wrongWords, setWrongWords] = useState([]);
  const [isRecording, setIsRecording] = useState(false);
  const [showResult, setShowResult] = useState(false);

  const connection = useRef(null);
  const mediaRecorderRef = useRef(null);

  useEffect(() => {
    const socket = new WebSocket(`wss://api.qurani.ai?api_key=${API_KEY}`);
    
    socket.onmessage = (event) => {
      try {
        const response = JSON.parse(event.data);
        if (response.event === "check_tilawa") {
          setData({
            chapterIndex: 1,
            verseIndex: response.verse_index || 1,
            wordIndex: response.word_index || 1,
          });
          if (response.tajweed_mistakes) {
            setMistakes((prev) => [...prev, ...response.tajweed_mistakes]);
            const newWrongs = response.tajweed_mistakes.map((m) => `${m.verse}-${m.word}`);
            setWrongWords((prev) => [...new Set([...prev, ...newWrongs])]);
          }
        }
      } catch (err) { 
        console.error("Error parsing AI response:", err); 
      }
    };

    connection.current = socket;
    return () => socket.close();
  }, []);

  const startSession = () => {
    const payload = { 
      method: "StartTilawaSession", 
      chapter_index: 1, 
      verse_index: 1, 
      word_index: 1, 
      hafz_level: 1, 
      tajweed_level: 3 
    };
    connection.current?.send(JSON.stringify(payload));
    setMistakes([]);
    setWrongWords([]);
    setShowResult(false);
    setData({ chapterIndex: 1, verseIndex: 1, wordIndex: 1 });
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = async (event) => {
        if (event.data.size > 0 && connection.current?.readyState === WebSocket.OPEN) {
          const buffer = await event.data.arrayBuffer();
          connection.current.send(buffer);
        }
      };

      mediaRecorder.start(100);
      setIsRecording(true);
      setShowResult(false);
    } catch (err) {
      alert("Gagal mengakses microphone. Pastikan izin sudah diberikan.");
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
    // Tampilkan hasil akhir setelah berhenti
    setShowResult(true);
  };

  return (
    <div style={{ padding: "40px", textAlign: "center", fontFamily: 'Arial, sans-serif' }}>
      <h1>🎙️ QRC Web Reviewer</h1>
      
      <div style={{ marginBottom: "20px" }}>
        <button onClick={startSession} style={btnStyle("#3b82f6")}>1. Setup Session</button>
        <button 
          onClick={isRecording ? stopRecording : startRecording} 
          style={btnStyle(isRecording ? "#ef4444" : "#10b981")}
        >
          {isRecording ? "⏹️ Stop & Review" : "🎤 2. Start Reciting"}
        </button>
      </div>

      <div style={{ 
        direction: "rtl", 
        backgroundColor: "#f9fafb", 
        padding: "30px", 
        borderRadius: "15px",
        boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)"
      }}>
        {alfatiha.map((verse, i) => (
          <p key={i} style={{ fontSize: "32px", lineHeight: "60px", margin: "10px 0" }}>
            {verse.split(" ").map((word, j) => {
              const vNum = i + 1;
              const wNum = j + 1;
              const isWrong = wrongWords.includes(`${vNum}-${wNum}`);
              const isPassed = data.verseIndex > vNum || (data.verseIndex === vNum && data.wordIndex > wNum);
              
              let color = "#374151"; // Default Gray
              if (isWrong) color = "#ef4444"; // Red for mistake
              else if (isPassed) color = "#10b981"; // Green for correct

              return (
                <span key={j} style={{ color, transition: 'color 0.3s', marginLeft: "8px" }}>
                  {word}
                </span>
              );
            })}
            <span style={{ fontSize: "16px", color: "#9ca3af", marginRight: "10px" }}>({i + 1})</span>
          </p>
        ))}
      </div>

      {/* --- HASIL AKHIR --- */}
      {showResult && (
        <div style={{ 
          marginTop: "30px", 
          padding: "20px", 
          backgroundColor: mistakes.length > 0 ? "#fef2f2" : "#f0fdf4",
          borderRadius: "10px",
          border: `1px solid ${mistakes.length > 0 ? "#fecaca" : "#bbf7d0"}`,
          textAlign: "left"
        }}>
          <h2 style={{ margin: "0 0 10px 0" }}>
            {mistakes.length > 0 ? "⚠️ Catatan Koreksi" : "✅ MasyaAllah, Sempurna!"}
          </h2>
          <p>Total kesalahan terdeteksi: <strong>{mistakes.length}</strong></p>
          
          {mistakes.length > 0 && (
            <ul style={{ paddingLeft: "20px" }}>
              {mistakes.map((m, idx) => (
                <li key={idx} style={{ marginBottom: "8px", color: "#b91c1c" }}>
                  <strong>Ayat {m.verse}:</strong> {m.message} 
                  <span style={{ fontSize: "0.85em", color: "#6b7280" }}> (Mirip suara: "{m.speachLike}")</span>
                </li>
              ))}
            </ul>
          )}
          <button 
            onClick={() => setShowResult(false)} 
            style={{ marginTop: "10px", padding: "5px 15px", cursor: "pointer" }}
          >
            Tutup
          </button>
        </div>
      )}
    </div>
  );
}

const btnStyle = (bg) => ({
  backgroundColor: bg,
  color: "white",
  padding: "12px 20px",
  margin: "0 10px",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer",
  fontSize: "16px",
  fontWeight: "bold"
});

export default App;