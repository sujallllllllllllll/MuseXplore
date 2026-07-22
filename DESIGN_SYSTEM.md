# MuseXplore Design System

## Color Palette

### Primary Colors
- **Primary 500**: `#6366f1` - Main brand color (buttons, accents)
- **Primary 600**: `#4f46e5` - Hover states
- **Primary 700**: `#4338ca` - Active states
- **Primary 400**: `#818cf8` - Light accents
- **Primary 200**: `#c7d2fe` - Subtle backgrounds

### Accent Colors
- **Accent 400**: `#fbbf24` - Warning/Live indicators
- **Accent 500**: `#f59e0b` - Offline banner

### Museum Theme
- **Museum Dark**: `#0d0d1a` - Hero backgrounds
- **Museum Mid**: `#181828` - Secondary backgrounds
- **Museum Card**: `#1e2030` - Card backgrounds (dark mode)

### Dark Mode Text (WCAG AA Compliant)
- **Primary**: `#f1f5f9` (slate-100) - Headings
- **Secondary**: `#cbd5e1` (slate-300) - Body text
- **Muted**: `#94a3b8` (slate-400) - Captions
- **Faint**: `#64748b` (slate-500) - Dividers

---

## Typography

### Font Family
- **Primary**: Inter, system-ui, sans-serif
- **Weight Range**: 400 (normal) to 900 (black)

### Scale
- **Hero Title**: 4xl → 6xl → 7xl (responsive)
- **Section Title**: xl → 2xl
- **Body Text**: base → lg
- **Labels**: xs (11px) with tracking-museum (0.08em)
- **Captions**: xs (10px)

### Letter Spacing
- **Museum Tracking**: 0.08em (uppercase labels)
- **Tight**: -0.025em (large headings)

---

## Spacing System

### Padding/Margin Scale
- **xs**: 0.5rem (8px)
- **sm**: 0.75rem (12px)
- **base**: 1rem (16px)
- **lg**: 1.5rem (24px)
- **xl**: 2rem (32px)
- **2xl**: 3rem (48px)
- **3xl**: 4rem (64px)

### Component Spacing
- **Hero Padding**: px-6 pb-10 (mobile) → px-20 pb-14 (desktop)
- **Content Max Width**: 3xl (48rem / 768px)
- **Section Gaps**: space-y-16 (4rem)
- **Card Gaps**: gap-4 (1rem)

---

## Border Radius

### Scale
- **sm**: 0.5rem (8px)
- **base**: 0.75rem (12px)
- **lg**: 1rem (16px)
- **xl**: 1.5rem (24px)
- **2xl**: 2rem (32px)
- **3xl**: 3rem (48px)
- **full**: 9999px (pills/circles)

### Usage
- **Buttons**: rounded-xl (1.5rem)
- **Cards**: rounded-2xl (2rem)
- **Pills**: rounded-full
- **Hero Images**: rounded-none

---

## Shadows

### Museum Shadow
```css
box-shadow: 0 4px 32px rgba(99, 102, 241, 0.18);
```
Used for: Primary buttons, active states, cards

### Glow Shadow
```css
box-shadow: 0 0 40px rgba(99, 102, 241, 0.25);
```
Used for: Audio player active state

### Card Hover
```css
box-shadow: 0 20px 56px rgba(0, 0, 0, 0.15);
/* Dark mode: rgba(0, 0, 0, 0.6) */
```

---

## Animations

### Timing
- **Fast**: 200ms - Micro-interactions
- **Standard**: 300ms - Most transitions
- **Slow**: 500-800ms - Page transitions
- **Very Slow**: 1200ms - Hero animations

### Easing
- **Standard**: cubic-bezier(0.16, 1, 0.3, 1)
- **Ease-in-out**: ease-in-out
- **Linear**: linear (waveforms)

### Keyframes

#### Fade Up
```css
@keyframes fade-up {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}
```

#### Hero Zoom
```css
@keyframes hero-zoom {
  from { transform: scale(1.1) translateY(10px); opacity: 0.3; }
  to { transform: scale(1) translateY(0); opacity: 0.5; }
}
```

#### Pulse Ring
```css
@keyframes pulse-ring {
  0% { transform: scale(1); opacity: 0.6; }
  70% { transform: scale(1.5); opacity: 0; }
  100% { transform: scale(1.5); opacity: 0; }
}
```

---

## Component Patterns

### Glass Morphism
```css
.glass {
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(0, 0, 0, 0.08);
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.06);
}

.dark .glass {
  background: rgba(30, 32, 48, 0.92);
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 4px 32px rgba(0, 0, 0, 0.4);
}
```

### Glass Dark (Audio Player)
```css
.glass-dark {
  background: rgba(17, 19, 34, 0.98);
  backdrop-filter: blur(24px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 -8px 48px rgba(0, 0, 0, 0.6);
}
```

### Museum Card Hover
```css
.museum-card {
  transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1),
              box-shadow 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.museum-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 20px 56px rgba(0, 0, 0, 0.15);
}
```

---

## Button Styles

### Primary Button
```jsx
className="px-6 py-3.5 rounded-xl bg-primary-500 text-white font-bold
  hover:bg-primary-600 hover:scale-105 active:scale-95
  transition-all duration-200 shadow-museum"
```

### Secondary Button
```jsx
className="px-6 py-3.5 rounded-xl bg-gray-100 dark:bg-slate-800
  text-gray-700 dark:text-slate-200 font-bold
  hover:bg-gray-200 dark:hover:bg-slate-700 hover:scale-105
  transition-all duration-200 border-2 border-gray-200 dark:border-slate-700"
```

### Language Pill (Active)
```jsx
className="px-6 py-3 rounded-full bg-primary-500 text-white
  shadow-museum ring-4 ring-primary-500/20 scale-105"
```

### Language Pill (Inactive)
```jsx
className="px-6 py-3 rounded-full bg-gray-100 dark:bg-slate-700
  border-2 border-gray-200 dark:border-slate-600
  hover:scale-105 hover:border-primary-300"
```

---

## Badge Styles

### Location Badge
```jsx
className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full
  bg-white/10 backdrop-blur-md border border-white/20
  text-[11px] font-bold tracking-museum text-white uppercase
  hover:bg-white/20 transition-all duration-300"
```

### Category Badge
```jsx
className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full
  bg-white/10 backdrop-blur-md border border-white/20
  text-[11px] font-bold tracking-museum text-white uppercase"
```

### Exhibit ID Badge
```jsx
className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full
  bg-primary-500/30 backdrop-blur-md border border-primary-400/30
  text-[11px] font-bold tracking-museum text-primary-200 uppercase"
```

---

## Icon Sizes

### Standard Icons
- **Small**: text-sm (14px)
- **Base**: text-base (16px)
- **Large**: text-xl (20px)
- **XL**: text-2xl (24px)
- **Hero**: text-5xl (48px) → text-6xl (60px)

### Icon Containers
- **Small**: w-9 h-9
- **Medium**: w-10 h-10 (accessibility buttons)
- **Large**: w-12 h-12 (exhibit cards)
- **XL**: w-16 h-16 (audio play button)
- **Hero**: w-24 h-24 (error states, homepage)

---

## Responsive Breakpoints

### Tailwind Defaults
- **sm**: 640px
- **md**: 768px
- **lg**: 1024px
- **xl**: 1280px

### Usage Patterns
- **Mobile First**: Base styles for mobile
- **Tablet**: md: prefix (768px+)
- **Desktop**: lg: prefix (1024px+)

### Hero Heights
- **Mobile**: h-[60vh]
- **Tablet**: md:h-[70vh]
- **Desktop**: lg:h-[75vh]

---

## Accessibility Guidelines

### Touch Targets
- **Minimum Size**: 44x44px (iOS/Android standard)
- **Buttons**: 10x10 (40px) minimum
- **Language Pills**: 12x12 (48px) for easy tapping

### Contrast Ratios (WCAG AA)
- **Normal Text**: 4.5:1 minimum
- **Large Text**: 3:1 minimum
- **Dark Mode**: Enhanced contrast with slate-100 for headings

### Focus States
```css
*:focus-visible {
  outline: 2px solid #6366f1;
  outline-offset: 3px;
  border-radius: 6px;
}
```

---

## Dark Mode Strategy

### Implementation
- Uses `class` strategy (not media query)
- Controlled via AccessibilityContext
- Applied to `<html>` element

### Color Adjustments
- **Backgrounds**: museum-dark, museum-card
- **Text**: slate-50 → slate-100 → slate-300
- **Borders**: white/5 → white/10 → white/20
- **Shadows**: Increased opacity for depth

---

## Performance Considerations

### Animations
- Use `transform` and `opacity` (GPU-accelerated)
- Avoid animating `width`, `height`, `top`, `left`
- Use `will-change` sparingly

### Images
- Hero images: object-cover with fixed height
- Lazy loading for off-screen content
- Fallback states for missing images

### Transitions
- Batch similar transitions together
- Use consistent timing functions
- Limit simultaneous animations

---

## Best Practices

### Do's ✅
- Use consistent spacing scale
- Apply hover states to all interactive elements
- Maintain 4.5:1 contrast ratio minimum
- Test on mobile devices
- Use semantic HTML
- Provide ARIA labels

### Don'ts ❌
- Don't use pure black (#000000)
- Don't animate layout properties
- Don't use animations longer than 1.5s
- Don't forget focus states
- Don't use small touch targets (<44px)
- Don't rely on color alone for information

---

## Component Checklist

When creating new components, ensure:

- [ ] Responsive design (mobile → tablet → desktop)
- [ ] Dark mode support
- [ ] Hover/active states
- [ ] Focus-visible styles
- [ ] Proper ARIA labels
- [ ] Consistent spacing
- [ ] Smooth transitions (200-300ms)
- [ ] Touch-friendly sizes (44px minimum)
- [ ] Loading states
- [ ] Error states
- [ ] Empty states

---

This design system ensures consistency, accessibility, and premium aesthetics across the entire MuseXplore application.
