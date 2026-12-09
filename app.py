"""Local dev server for Lakjit. Production is plain static hosting (Netlify):
everything is in index.html + static/, no backend required.

    python app.py     ->  http://localhost:5001
"""
from flask import Flask, send_from_directory

app = Flask(__name__, static_folder='static', static_url_path='/static')


@app.route('/')
def index():
    return send_from_directory('.', 'index.html')


@app.route('/<path:name>')
def root_file(name):
    if name in {'manifest.json', 'sw.js', 'robots.txt', 'sitemap.xml'}:
        return send_from_directory('.', name)
    return ('Not found', 404)


if __name__ == '__main__':
    app.run(debug=True, port=5001)
