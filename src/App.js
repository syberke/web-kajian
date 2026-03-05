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

// Ganti dengan API KEY kamu
const API_KEY = "key_dGWr9YYP2u4Hjl7U8aldN";

export default function QrcExample() {
  const [data, setData] = useState({
    verseIndex: 1,
    wordIndex: 1,
  });
  const [wrongWords, setWrongWords] = useState([]);
  const [isRecording, setIsRecording] = useState(false);

  const connection = useRef(null);
  const mediaRecorderRef = useRef(null);

  useEffect(() => {
    const socket = new WebSocket(`wss://api.qurani.ai?api_key=${API_KEY}`);

    socket.onopen = () => console.log("Connected to AI Server");

    socket.onmessage = (event) => {
      try {
        const response = JSON.parse(event.data);
        console.log("Response AI:", response);

        if (response.event === "check_tilawa") {
          // Update posisi bacaan
          setData({
            verseIndex: response.verse_index || 1,
            wordIndex: response.word_index || 1,
          });

          // Simpan kata yang salah tajwid agar jadi MERAH
          if (response.tajweed_mistakes && response.tajweed_mistakes.length > 0) {
            const newWrongs = response.tajweed_mistakes.map(m => `${m.verse}-${m.word}`);
            setWrongWords((prev) => [...new Set([...prev, ...newWrongs])]);
          }
        }
      } catch (err) {
        console.error("Parse error:", err);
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
      tajweed_level: 3,
    };
    connection.current?.send(JSON.stringify(payload));
    setWrongWords([]); // Reset kesalahan saat mulai baru
    setData({ verseIndex: 1, wordIndex: 1 });
    console.log("Session Started");
  };

  const startRecording = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mediaRecorder = new MediaRecorder(stream);
    mediaRecorderRef.current = mediaRecorder;

    mediaRecorder.ondataavailable = async (event) => {
      if (event.data.size > 0 && connection.current?.readyState === WebSocket.OPEN) {
        const buffer = await event.data.arrayBuffer();
        connection.current.send(buffer);
      }
    };

    mediaRecorder.start(200); // Kirim potongan suara setiap 200ms
    setIsRecording(true);
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current?.stream.getTracks().forEach(track => track.stop());
    setIsRecording(false);
  };

  return (
    <div style={{ padding: "40px", textAlign: "center", direction: "ltr" }}>
      <div style={{ marginBottom: "20px" }}>
        <button onClick={startSession} style={btnStyle("#3b82f6")}>1. Start Session</button>
        <button 
          onClick={isRecording ? stopRecording : startRecording} 
          style={btnStyle(isRecording ? "#ef4444" : "#10b981")}
        >
          {isRecording ? "Stop Recording" : "2. Start Recording"}
        </button>
      </div>

      <div dir="rtl" style={{ backgroundColor: "#f3f4f6", padding: "30px", borderRadius: "10px" }}>
        {alfatiha.map((verse, i) => (
          <React.Fragment key={i}>
            <span style={{ fontSize: "30px", lineHeight: "60px" }}>
              {verse.split(" ").map((word, j) => {
                const vNum = i + 1;
                const wNum = j + 1;
                
                // Logika Warna
                const isWrong = wrongWords.includes(`${vNum}-${wNum}`);
                const isPassed = data.verseIndex > vNum || (data.verseIndex === vNum && data.wordIndex > wNum);

                let color = "#374151"; // Default Abu-abu
                if (isWrong) color = "#ef4444"; // Salah: Merah
                else if (isPassed) color = "#10b981"; // Benar: Hijau

                return (
                  <span key={j} style={{ color, transition: "color 0.3s", marginLeft: "8px" }}>
                    {word}
                  </span>
                );
              })}
            </span>
            <span style={{ 
               display: "inline-block", 
               width: "30px", height: "30px", 
               border: "1px solid #ccc", 
               borderRadius: "50%", 
               lineHeight: "30px", 
               fontSize: "12px", 
               margin: "0 10px" 
            }}>
              {i + 1}
            </span>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

const btnStyle = (bg) => ({
  backgroundColor: bg,
  color: "white",
  padding: "10px 20px",
  margin: "5px",
  border: "none",
  borderRadius: "5px",
  cursor: "pointer",
  fontWeight: "bold"
});