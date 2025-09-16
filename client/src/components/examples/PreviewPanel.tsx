import PreviewPanel from '../PreviewPanel'

const sampleHtml = `<article>
  <h1>Reset user passwords</h1>
  <p class="audience"><strong>Audience:</strong> System administrators</p>
  <hr>
  <h2>Overview</h2>
  <p>This article explains how to reset user passwords when they cannot sign in.</p>
  <hr>
  <h2>Prerequisites</h2>
  <ul>
    <li>Administrator access to the system</li>
    <li>User management permissions</li>
  </ul>
  <hr>
  <h2>Steps</h2>
  <ol>
    <li>Go to Users page in the admin panel.</li>
    <li>Find the user whose password needs resetting.</li>
    <li>Click the Reset Password button next to their name.</li>
    <li>Confirm the action when prompted.</li>
  </ol>
  <hr>
  <h2>Troubleshooting</h2>
  <ul>
    <li>If Reset Password is disabled, confirm your role includes user management permissions.</li>
  </ul>
  <hr>
  <h2>Further reading</h2>
  <ul>
    <li><a href="[GUIDE_URL]">User management guide</a></li>
  </ul>
</article>`

export default function PreviewPanelExample() {
  return (
    <div className="h-[600px] w-full">
      <PreviewPanel 
        htmlContent={sampleHtml}
        isLoading={false}
      />
    </div>
  )
}