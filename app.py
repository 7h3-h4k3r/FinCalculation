from flask import Flask, jsonify, render_template, request, Response
import json
from models import db, Scenario
from calculators import CALCS, to_csv

app = Flask(__name__)
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///scenarios.db"
db.init_app(app)
with app.app_context(): db.create_all()

def run(calc, data):
    if calc not in CALCS: raise ValueError("Unknown calculator")
    return CALCS[calc](data)

@app.get("/")
def index(): return render_template("index.html")

@app.post("/api/calculate/<calc>")
def calculate(calc):
    try: return jsonify(run(calc, request.get_json(force=True) or {}))
    except (ValueError, ZeroDivisionError, OverflowError) as e: return jsonify(error=str(e)), 400

@app.get("/api/export/csv/<calc>")
def export(calc):
    try: res = run(calc, request.args.to_dict())
    except (ValueError, ZeroDivisionError) as e: return jsonify(error=str(e)), 400
    return Response(to_csv(res), mimetype="text/csv", headers={"Content-Disposition": f"attachment; filename={calc}.csv"})

@app.get("/api/scenarios")
def list_s(): return jsonify([s.to_dict() for s in Scenario.query.order_by(Scenario.id.desc())])

@app.post("/api/scenarios")
def add_s():
    d = request.get_json(force=True)
    s = Scenario(name=(d.get("name") or "Untitled")[:80], calc_type=d["calc_type"],
                 inputs=json.dumps(d["inputs"]), summary=json.dumps(d.get("summary", [])))
    db.session.add(s); db.session.commit(); return jsonify(s.to_dict()), 201

@app.delete("/api/scenarios/<int:sid>")
def del_s(sid):
    s = db.session.get(Scenario, sid)
    if s: db.session.delete(s); db.session.commit()
    return jsonify(ok=True)

if __name__ == "__main__": app.run(debug=True)
