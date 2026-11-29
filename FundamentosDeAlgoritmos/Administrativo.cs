using System;
 
namespace FundamentosDeAlgoritmos
{
    public class Administrativo
    {
        public string Usuario { get; set; }
        public string Contrasena { get; set; }
 
        public Administrativo(string usuario, string contrasena)
        {
            Usuario = usuario;
            Contrasena = contrasena;
        }
    }
}