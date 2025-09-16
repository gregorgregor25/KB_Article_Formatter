# KB Article Formatter Design Guidelines

## Design Approach
**System-Based Approach**: Following Material Design principles for a productivity-focused tool that emphasizes clarity, efficiency, and professional workflow optimization.

## Core Design Elements

### Color Palette
**Dark Mode Primary** (default):
- Background: 218 23% 11% (deep blue-grey)
- Surface: 218 20% 16% (elevated cards/panels)
- Primary: 217 91% 60% (professional blue)
- Text Primary: 0 0% 95% (near white)
- Text Secondary: 0 0% 70% (muted grey)

**Light Mode**:
- Background: 0 0% 98% (near white)
- Surface: 0 0% 100% (pure white)
- Primary: 217 91% 50% (deeper blue)
- Text Primary: 218 27% 8% (dark blue-grey)

### Typography
- **Primary Font**: Inter (Google Fonts) - excellent readability for technical content
- **Monospace**: JetBrains Mono (Google Fonts) - for code output
- **Hierarchy**: Text-sm for labels, text-base for body, text-lg for section headers

### Layout System
**Tailwind Spacing**: Consistent use of units 2, 4, 6, 8, 12, 16
- Padding: p-4 for cards, p-6 for main content areas
- Margins: m-2 for tight spacing, m-4 for section separation
- Gaps: gap-4 for form elements, gap-6 for major sections

### Component Library

**Layout**: Two-column split layout
- Left: Input panel with textarea and controls (40% width)
- Right: Live preview panel with formatted output (60% width)
- Responsive: Stack vertically on mobile

**Input Panel**:
- Large textarea with syntax highlighting for rough notes
- Character counter and formatting hints
- "Transform" button (primary blue)
- Quick template buttons below input

**Preview Panel**:
- Clean HTML article preview with KB styling
- Copy-to-clipboard button (outline variant)
- Validation indicators showing structure compliance
- Toggle between preview and raw HTML code view

**Navigation**:
- Simple header with tool name and settings icon
- No complex navigation required - single-purpose tool

**Forms**:
- Minimal form elements focusing on the main textarea
- Clear labels and helper text
- Validation states with subtle color feedback

**Data Display**:
- Preview uses clean typography matching Zendesk Guide aesthetics
- Code view uses monospace font with subtle syntax highlighting
- Validation checklist with green checkmarks for completed requirements

**Overlays**:
- Settings modal for preferences (dark/light mode, AI model selection)
- Help overlay explaining house style rules
- Simple toast notifications for copy actions

### Visual Hierarchy
- Primary focus on the input-output workflow
- Subtle borders and shadows to define content areas
- Generous whitespace for reduced cognitive load
- Progressive disclosure - advanced options tucked away

### Interactions
- Real-time preview updates as user types (debounced)
- Smooth transitions between preview and code view
- Keyboard shortcuts for common actions
- Auto-save draft content to localStorage

This design prioritizes workflow efficiency over visual flair, ensuring content creators can focus on transforming their notes without interface distractions.