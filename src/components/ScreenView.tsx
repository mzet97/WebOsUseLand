import React from 'react';

const ScreenView = React.forwardRef<HTMLDivElement, Record<string, never>>((_props, ref) => {
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useImperativeHandle(ref, () => containerRef.current as HTMLDivElement);

  React.useEffect(() => {
    // v86 screen adapter expects two children: text div and canvas
    const el = containerRef.current;
    if (el && el.childElementCount === 0) {
      const textDiv = document.createElement('div');
      textDiv.style.whiteSpace = 'pre';
      textDiv.style.font = '24px monospace';
      textDiv.style.lineHeight = '24px';
      const canvas = document.createElement('canvas');
      canvas.style.display = 'none';
      el.append(textDiv, canvas);
    }
  }, []);

  return <div className="screen" id="screen_container" ref={containerRef} />;
});

export default ScreenView;
