import pathlib, unittest
base=pathlib.Path(__file__).resolve().parent.parent
class T(unittest.TestCase):
 def test_files(self):
  for f in ["index.html","js/app.js","manifest.webmanifest","sw.js","version.json","privacidade.html","excluir-conta.html","supabase/schema.sql"]:
   self.assertTrue((base/f).exists(),f)
 def test_only_marcelo(self):
  s=(base/"supabase/schema.sql").read_text()
  self.assertIn("marcelo1983davi@gmail.com",s)
  self.assertNotIn("juliana",s.lower())
 def test_version(self):
  self.assertIn("1.0.0",(base/"version.json").read_text())
  self.assertIn("1.0.0",(base/"js/app.js").read_text())
 def test_features(self):
  s=(base/"index.html").read_text()
  for word in ["Registrar aplicação","Exames","Evolução corporal","Próxima aplicação"]:
   self.assertIn(word,s)
if __name__=="__main__": unittest.main()
