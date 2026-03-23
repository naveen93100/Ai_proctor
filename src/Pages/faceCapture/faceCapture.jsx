import { useState,useEffect,useRef } from "react"
import { useNavigate } from "react-router-dom"
import * as faceapi from 'face-api.js';

function FaceCapture({stateManager}) {
    const [height, setHeight] = useState(0);
    const [width, setWidth] = useState(0);

    const videoRef = useRef();
    const canvasRef = useRef();
    const [capturedImage, setCapturedImage] = useState(null);
    const navigate = useNavigate();

    useEffect(()=>{
        const startVideo = async()=>{
            const stream = await navigator.mediaDevices.getUserMedia({video:true});
            videoRef.current.srcObject = stream;
        };
        startVideo();
    },[]);

    const captureImage = async()=>{
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d",{willReadFrequently: true});

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        setHeight(canvas.height);
        setWidth(canvas.width);

        ctx.drawImage(video,0,0,canvas.width, canvas.height);

        const dataUrl = await canvas.toDataURL("image/png");
        setCapturedImage(dataUrl); 
    }

    const handleConfirm=()=>{
        navigate("/test-panel", {state:{
            capturedImage,
            width,
            height
        }});
        // stateManager(3);
    }

    
  return (
    <>
      <div>
        <h2>Align your Face & Click Capture</h2>
        <video ref={videoRef} autoPlay muted/>
        <canvas ref={canvasRef} style={{display:'none'}}></canvas>

        {capturedImage &&(
            <img src={capturedImage} alt="Captured Face"  />
        )}

        <div>
            <button
            onClick={captureImage}
            >
            Capture
            </button>
            {capturedImage && (
                <button
                    onClick={handleConfirm}
                >
                    Confirm & Continue
                </button>
            )}
        </div>
      </div>
    </>
  )
}

export default FaceCapture
