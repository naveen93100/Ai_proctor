import { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./aiProctor.css";
// import * as faceapi from "face-api.js";
import * as faceapi from '@vladmandic/face-api';

// {setCounterFun}
function AiProctor() {
  const videoRef = useRef(null);
  const topVideoRef = useRef(null);
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [counter, setCounter] = useState(3);
  const [modelLoaderFlag, setModelLoaderFlag] = useState(false);
  const intervalRef = useRef(null);

  const [checkFlag, setCheckFlag] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  //showable use-effect
  //load the model & start the video-stream 
  useEffect(() => {
    const loadFaceModelsAndStart = async () => {
      try {
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri("/models"),
          faceapi.nets.faceLandmark68Net.loadFromUri("/models"),
          faceapi.nets.faceRecognitionNet.loadFromUri("/models"),
          faceapi.nets.faceExpressionNet.loadFromUri("/models"),
        ]);
        await startVideo();
        console.log("Model loading complete.")
        setModelLoaderFlag(true);
      } catch (error) {
        console.log("Model Loading Error! ", error);
      }
    };

    const startVideo = async () => {
      navigator.mediaDevices
        .getUserMedia({ video: true })
        .then((stream) => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
          console.log("Video Stream Found.");
          setCheckFlag(true);
        })
        .catch((error) => console.log("Webcam Error... ", error));
    };

    loadFaceModelsAndStart();

  }, [])

  //computable useEffect
  useEffect(() => {

    if (!modelLoaderFlag || !checkFlag) return;

    const codeRunner = async () => {

      const image = new Image();
      image.src = location.state?.capturedImage;

      await new Promise((resolve, reject) => {
        image.onload = () => {
          console.log("Image loaded:", image.width, image.height);
          resolve();
        };
        image.onerror = (err) => {
          console.log("Encountered error while loading image.")
          reject(err)
        };
      });

      if (image.src) {
        console.log("Image has source");
      }

      //single face matcher
      async function createLabeledDescriptor(imageEl) {
        const detection = await faceapi
          .detectSingleFace(imageEl, new faceapi.TinyFaceDetectorOptions())
          .withFaceLandmarks()
          .withFaceDescriptor();
        if (!detection) throw new Error("No face found in candidate image.");
        return new faceapi.LabeledFaceDescriptors("Candidate", [
          detection.descriptor,
        ]);
      }

      const handleVideoPlay = async () => {
        const video = videoRef.current;
        if (!videoRef.current) {
          console.log("Video ref not found while playing video.")
        }
        const canvas = faceapi.createCanvasFromMedia(video);
        canvasRef.current = canvas;

        // Append canvas to container and style it
        if (containerRef.current) {
          containerRef.current.appendChild(canvas);
          canvas.classList.add("canvasElement");
        }

        const displaySize = {
          width: video.videoWidth,
          height: video.videoHeight,
        };
        console.log("display size given to the faceapi");
        console.log({ displaySize });

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;


        faceapi.matchDimensions(canvas, displaySize);

        console.log("before disaster");
        const labeledCandidateImage = await createLabeledDescriptor(image);
        console.log("after disaster");
        const faceMatcher = new faceapi.FaceMatcher([labeledCandidateImage], 0.6);

        if (modelLoaderFlag) {
          intervalRef.current = setInterval(async () => {

            const detections = await faceapi
              .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
              .withFaceLandmarks()
              .withFaceDescriptors()
              .withFaceExpressions();

            //core-logic

            if (detections.length > 1) {
              console.log("More than 1 face detected.")
              setCounter((prev) => prev - 1);
            }
            if (detections.length === 0) {
              console.log("No face detected.");
              setCounter((prev) => prev - 1);
            }
            // candidate-face matching flag
            let matchFound = false;
            detections.forEach((detection, index) => {
              console.log(detection);
              // 1.) candidate-face matching
              const bestMatch = faceMatcher.findBestMatch(detection.descriptor);
              if (bestMatch.label === "Candidate") matchFound = true;
              if (!matchFound) {
                console.log("Face Other than candidate Found");
                setCounter((prev) => prev - 1);
              }

              // 2.) eye tracking
              const positions = detection.landmarks._positions;

              const leftEye = positions.slice(36, 42);
              const rightEye = positions.slice(42, 48);
              const noseTip = positions[30]; // Approximate center

              const getCenter = (points) => {
                const x = points.reduce((sum, pt) => sum + pt.x, 0) / points.length;
                const y = points.reduce((sum, pt) => sum + pt.y, 0) / points.length;
                return { x, y };
              };

              const leftEyeCenter = getCenter(leftEye);
              const rightEyeCenter = getCenter(rightEye);
              const eyeCenter = {
                x: (leftEyeCenter.x + rightEyeCenter.x) / 2,
                y: (leftEyeCenter.y + rightEyeCenter.y) / 2,
              };

              const dx = eyeCenter.x - noseTip.x;
              const dy = eyeCenter.y - noseTip.y;

              // const H_THRESHOLD = 5; // horizontal sensitivity
              // const V_THRESHOLD = 120; // Vertical sensitivity

              let direction = "center";
              if (dx < -50) direction = "left";
              else if (dx > 50) direction = "right";
              else if (dy > -50) direction = "up";
              else if (dy < -90) direction = "down";
              console.log(`Face #${index + 1} is looking: ${direction}`);


              if (direction !== "center") {
                setCounter((prev) => prev - 1);
              }
            });

            const resizedDetections = faceapi.resizeResults(
              detections,
              displaySize
            );

            const ctx = canvas.getContext("2d", { willReadFrequently: true });
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            // ctx.clearRect(0, 0, 1080, 720);

            faceapi.draw.drawDetections(canvas, resizedDetections);
            faceapi.draw.drawFaceLandmarks(canvas, resizedDetections);
            faceapi.draw.drawFaceExpressions(canvas, resizedDetections);

            console.log("inside the interval counter ", counter);
          }, 3000);


        }

        return () => clearInterval(intervalRef.current); // cleanup
      };

      if (videoRef.current) {
        videoRef.current.addEventListener("playing", handleVideoPlay);
      }

      return () => {
        if (videoRef.current) {
          videoRef.current.removeEventListener("playing", handleVideoPlay);
        }
      };

    }
    codeRunner();
    ///////////////////////////////////////////////////////////////
    ///////////////////////////////////////////////////////////////
  }, [modelLoaderFlag, checkFlag]);

  useEffect(() => {

    if (counter === 3) return;
    // console.log("Interval reference ",intervalRef.current);
    console.log("Chances are reduced, remaining chances", counter);
    // alert("Chances are reduced, remaining chances",counter);

    // if(counter===0){
    //   alert("Your test has ended due to cheating or attempting to cheat in the test...");
    //   clearInterval(intervalRef.current);
    //   console.log("Now navigate to the other page.1")
    //   navigate("/face-capture");
    // }

  }, [counter]);


  return (
    <>
      <div ref={containerRef} className="container-body">
        <video
          ref={videoRef}
          className="videoElement"
          width="720"
          height="480"
          autoPlay
          muted
        ></video>
      </div>

      {/* <div className="new">
          <div className="outDiv">
            <video ref={topVideoRef} className="top-video" autoPlay muted></video>
          </div>

          This is the container div
      </div> */}
    </>
  );
}

export default AiProctor;
