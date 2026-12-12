"use strict";
(() => {
  const environments = [
    "equation", "equation*", "align", "align*", "alignat", "alignat*",
    "gather", "gather*", "multline", "multline*"
  ];
  const delimiters = [
    { left: "$$", right: "$$", display: true },
    { left: "\\[", right: "\\]", display: true },
    { left: "\\(", right: "\\)", display: false },
    ...environments.map(name => ({
      left: "\\begin{" + name + "}", right: "\\end{" + name + "}", display: true
    })),
    { left: "$", right: "$", display: false }
  ];
  const options = { strict: "ignore", trust: false, throwOnError: false };

  // An explicit empty base preserves LaTeX spacing before standalone scripts.
  const normalize = tex => tex.replace(/\\[,;! :](?=\s*[\^_])/g, "$&{}");

  window.renderStudyMath = root => {
    if (!root) return;
    for (const expression of root.querySelectorAll("[data-study-tex]")) {
      if (expression.firstElementChild) continue;
      window.katex.render(normalize(expression.textContent), expression, {
        ...options, displayMode: expression.dataset.studyTex === "display"
      });
    }
    window.renderMathInElement(root, {
      ...options, delimiters, preProcess: normalize,
      ignoredClasses: ["katex", "katex-display", "katex-error"]
    });
  };
})();
