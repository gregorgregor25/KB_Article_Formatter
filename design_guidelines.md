# KB Article Formatter Design Guidelines

## Design Approach
**Reference-Based Approach**: Drawing inspiration from modern community platforms like Discord, Figma Community, and Linear to create an engaging, vibrant interface that transforms the productivity tool into a more dynamic experience while maintaining workflow efficiency.

## Core Design Elements

### Color Palette
**Light Mode Primary** (default):
- Background: 0 0% 99% (clean white)
- Surface: 0 0% 100% (pure white cards)
- Primary: 180 100% 42% (vibrant teal)
- Secondary: 320 85% 60% (bright pink/magenta)
- Accent: 240 100% 95% (light blue background tints)
- Text Primary: 210 20% 15% (dark blue-grey)
- Text Secondary: 210 15% 45% (medium grey)

**Dark Mode**:
- Background: 225 15% 8% (deep dark blue)
- Surface: 225 12% 12% (elevated dark cards)
- Primary: 180 100% 50% (bright teal)
- Secondary: 320 85% 65% (vivid pink)
- Text Primary: 0 0% 95% (near white)
- Text Secondary: 210 10% 70% (light grey)

### Typography
- **Primary Font**: Inter (Google Fonts) - modern, readable
- **Monospace**: JetBrains Mono (Google Fonts) - code preview
- **Display Font**: Inter (600 weight) - hero and section headings
- **Hierarchy**: Text-xs for meta, text-sm for body, text-lg for headers, text-2xl+ for hero

### Layout System
**Tailwind Spacing**: Units 2, 4, 6, 8, 16, 24
- Container padding: p-6 to p-8 for sections
- Card spacing: p-4 to p-6
- Section gaps: gap-8 to gap-16 for major separations

### Component Library

**Hero Section**:
- Full-width gradient background (teal to pink subtle gradient)
- Large typography with tool name and value proposition
- Animated background elements or geometric shapes
- Primary CTA button leading to main tool interface

**Navigation**:
- Clean header with logo/name on left
- Settings, help, and user options on right
- Glassmorphism effect with backdrop blur

**Main Interface Layout**:
- Card-based sections instead of rigid panels
- Input card with rounded corners, shadows, and teal accent borders
- Preview card with clean white background and subtle shadows
- Floating action buttons for primary actions

**Feature Cards**:
- Grid of capability cards showcasing tool features
- Each card with colored accent (alternating teal/pink)
- Icons, concise descriptions, and subtle hover effects
- Clean typography hierarchy

**Input Areas**:
- Modern textarea with floating labels
- Gradient borders on focus states
- Character counters with teal accent colors
- Template quick-access buttons as colorful pills

**Preview Panel**:
- Clean article preview with professional styling
- Toggle buttons (preview/code) as segmented controls
- Copy actions with success state feedback
- Validation checklist with teal checkmarks

**Interactive Elements**:
- Buttons use primary teal with white text
- Secondary buttons use outline style with teal borders
- Pink accent for destructive or alternative actions
- Rounded corners (rounded-lg to rounded-xl)

### Visual Hierarchy
- Hero section draws immediate attention
- Card-based layout creates clear content groupings
- Colorful accents guide user attention to key actions
- Generous whitespace maintains readability
- Progressive disclosure through expandable sections

### Animations
- Subtle fade-ins for cards and sections
- Smooth transitions for mode toggles
- Gentle hover animations on interactive elements
- Loading states with teal accent colors

### Images
**Hero Background**: Abstract geometric pattern or community-inspired illustration featuring teal and pink gradients, positioned as full-width background behind hero content.

**Feature Icons**: Modern line icons throughout feature cards - no custom images needed, use icon library with teal accent colors.

**Community Elements**: Avatar placeholders or community symbols in testimonial/social proof sections if included.

This design transforms the utilitarian formatter into an engaging platform experience while preserving the core workflow efficiency through thoughtful use of vibrant colors, modern card layouts, and community platform aesthetics.