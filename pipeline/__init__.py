"""Speech & Lyrics Analyzer pipeline.

`sections` and `nltk_features` import only the standard library and nltk, so
they run both in CPython (Netlify build) and in Pyodide (browser).
"""
