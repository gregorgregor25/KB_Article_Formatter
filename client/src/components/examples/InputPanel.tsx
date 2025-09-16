import { useState } from 'react'
import InputPanel from '../InputPanel'

export default function InputPanelExample() {
  const [value, setValue] = useState("Title: How to reset user passwords\nAudience: System administrators\n\nThis article covers password reset procedures.\n\nPrerequisites:\n- Admin access\n- User management permissions\n\nSteps:\n1. Go to Users page\n2. Find the user\n3. Click Reset Password\n4. Confirm action")
  
  const handleTransform = () => {
    console.log('Transform triggered with content:', value)
  }
  
  return (
    <div className="h-[600px] w-full">
      <InputPanel 
        value={value}
        onChange={setValue}
        onTransform={handleTransform}
        isTransforming={false}
      />
    </div>
  )
}