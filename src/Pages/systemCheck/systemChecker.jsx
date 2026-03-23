import {useEffect, useState } from 'react';
import {useNavigate} from "react-router-dom";


function SystemChecker({stateManager}) {
    const navigate = useNavigate();
    const [cameraStatus,setCameraStatus] = useState('Checking...');

    const checkCamera = async()=>{
        try {
            const stream = await navigator.mediaDevices.getUserMedia({video:true});
            stream.getTracks().forEach((track)=>track.stop());
            setCameraStatus("Camera Working ✅");
        } catch (error) {
            setCameraStatus("Camera not accessible ❌");
        }
    };

    const handleNext = ()=>{
        navigate("/face-capture");
        // stateManager(2);
    }

    useEffect(()=>{
        checkCamera();
    },[]);

  return (
    <>
        <div>
            <h1>System Compatibility Check</h1>
            <p>{cameraStatus}</p>
            <ul>
                <li>Allow Camera Access</li>
                <li>Ensure Stable Lighting</li>
                <li>Face Should Be Visible</li>
            </ul>
            <button
            onClick={handleNext}
            disabled={cameraStatus!=="Camera Working ✅"}
            className='checker-btn'
            >
                Start Face Capture
            </button>
        </div>
    
    </>
  )
}

export default SystemChecker
