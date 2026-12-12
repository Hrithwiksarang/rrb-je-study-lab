import unittest

from build_study_content import math_html


class NoteMathTest(unittest.TestCase):
    def test_align_retains_rows_and_relation_symbols(self):
        source = r"""
        \begin{formulabox}[Core relations]
        \begin{align*}
        p_1 &< p_2 \\
        q &= \frac{m}{t}
        \end{align*}
        \end{formulabox}
        """
        self.assertIn(
            '<span data-study-tex="display">'
            r'\begin{align*}' '\n'
            r'        p_1 &amp;&lt; p_2 \\' '\n'
            r'        q &amp;= \frac{m}{t}' '\n'
            r'        \end{align*}</span>',
            math_html(source),
        )

    def test_inline_math_survives_table_conversion(self):
        source = r"\begin{tabular}{l} Pressure \\ \(p<p_\text{amb}\) \\ \end{tabular}"
        self.assertIn(
            '<td><span data-study-tex="inline">' r'p&lt;p_\text{amb}' '</span></td>',
            math_html(source),
        )

    def test_caption_is_renderable_and_alt_stays_plain(self):
        source = r"\begin{wrapnote}{0.3\textwidth}{Move $B \to B'$}\includegraphics{beam.png}\end{wrapnote}"
        result = math_html(source, "test", {"beam.png"})
        self.assertIn(r'alt="Move $B \to B&#x27;$"', result)
        self.assertIn(r"""<figcaption>Move <span data-study-tex="inline">B \to B'</span></figcaption>""", result)

    def test_roman_list_label_is_not_interpreted_as_math(self):
        source = r"\begin{enumerate}[label=\textbf{\(\roman*\)}]\item First\end{enumerate}"
        self.assertIn('<ol type="i"><li> First</ol>', math_html(source))


if __name__ == "__main__":
    unittest.main()
