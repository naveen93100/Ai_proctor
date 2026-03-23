import {useState } from 'react';

import SystemChecker from '../systemCheck/systemChecker';
import FaceCapture from '../faceCapture/faceCapture';
import AiProctor from '../aiProctor/aiProctor';

function Integrator() {
    const [state,setState] = useState(1);
    const [imageData,setImageData] = useState("");


  return (
    <>
        <div>
            {state===1 && <SystemChecker stateManager={setState} />}
            {state===2 && <FaceCapture stateManager={setState}/>}
            {state===3 && <AiProctor stateManager={setState}/>}           
        </div>
    
    </>
  )
}

export default Integrator
