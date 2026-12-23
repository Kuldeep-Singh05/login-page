import { useEffect, useLayoutEffect, useRef } from "react";

function measureShell(shell) {
  const previousInlineHeight = shell.style.height;
  shell.style.height = "auto";
  const nextHeight = shell.scrollHeight;
  shell.style.height = previousInlineHeight;
  return nextHeight;
}

function AuthSwitch({ page, motion, direction, children }) {
  const innerRef = useRef(null);
  const previousHeightRef = useRef(0);

  useLayoutEffect(() => {
    const shell = innerRef.current?.querySelector(".auth-shell");
    if (!shell) {
      return undefined;
    }

    const nextHeight = measureShell(shell);
    const previousHeight = previousHeightRef.current;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!previousHeight || previousHeight === nextHeight || reduceMotion) {
      shell.style.height = `${nextHeight}px`;
      previousHeightRef.current = nextHeight;
      return undefined;
    }

    shell.style.height = `${previousHeight}px`;

    const frame = window.requestAnimationFrame(() => {
      shell.style.height = `${nextHeight}px`;
      previousHeightRef.current = nextHeight;
    });

    return () => window.cancelAnimationFrame(frame);
  }, [page]);

  useEffect(() => {
    if (motion !== "idle") {
      return undefined;
    }

    const shell = innerRef.current?.querySelector(".auth-shell");
    if (!shell) {
      return undefined;
    }

    function syncHeight() {
      const nextHeight = measureShell(shell);
      if (Math.abs(nextHeight - shell.getBoundingClientRect().height) < 2) {
        shell.style.height = `${nextHeight}px`;
        previousHeightRef.current = nextHeight;
        return;
      }

      shell.style.height = `${nextHeight}px`;
      previousHeightRef.current = nextHeight;
    }

    const observer = new ResizeObserver(syncHeight);
    const card = shell.querySelector(".login-card");
    const brand = shell.querySelector(".auth-brand");
    if (card) observer.observe(card);
    if (brand) observer.observe(brand);
    window.addEventListener("resize", syncHeight);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", syncHeight);
    };
  }, [page, motion]);

  return (
    <div
      className={`auth-switch auth-switch-${motion} auth-switch-${direction} auth-switch-ready`}
      data-page={page}
    >
      <div className="auth-switch-inner" ref={innerRef}>
        {children}
      </div>
    </div>
  );
}

export default AuthSwitch;
