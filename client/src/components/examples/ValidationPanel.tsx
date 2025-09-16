import ValidationPanel from '../ValidationPanel'

const sampleHtml = `<article>
  <h1>Reset user passwords</h1>
  <p class="audience"><strong>Audience:</strong> System administrators</p>
  <hr>
  <h2>Overview</h2>
  <p>This article explains how to reset user passwords when they cannot sign in.</p>
  <hr>
  <h2>Steps</h2>
  <ol>
    <li>Go to Users page in the admin panel.</li>
    <li>Find the user whose password needs resetting.</li>
    <li>Click the Reset Password button next to their name.</li>
  </ol>
  <hr>
  <h2>Further reading</h2>
  <ul>
    <li><a href="[GUIDE_URL]">User management guide</a></li>
  </ul>
</article>`

export default function ValidationPanelExample() {
  return (
    <div className="h-[400px] w-[300px]">
      <ValidationPanel htmlContent={sampleHtml} />
    </div>
  )
}