from flask_sqlalchemy import SQLAlchemy
import json
db = SQLAlchemy()

class Scenario(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(80), nullable=False)
    calc_type = db.Column(db.String(30), nullable=False)
    inputs = db.Column(db.Text, nullable=False)
    summary = db.Column(db.Text, default="[]")
    def to_dict(self):
        return dict(id=self.id, name=self.name, calc_type=self.calc_type,
                    inputs=json.loads(self.inputs), summary=json.loads(self.summary))
