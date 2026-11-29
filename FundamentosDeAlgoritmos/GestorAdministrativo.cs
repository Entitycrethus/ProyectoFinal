using System;
using System.Collections.Generic;
 
namespace FundamentosDeAlgoritmos
{
    public class GestorAdministrativos
    {
        // Lista en memoria para almacenar al personal registrado
        private List<Administrativo> listaPersonal = new List<Administrativo>();
 
        public GestorAdministrativos()
        {
            // Creamos un usuario Administrador por defecto para la primera ejecución
            listaPersonal.Add(new Administrativo("admin", "admin123"));             // Usuario Direccion
            listaPersonal.Add(new Administrativo("secretaria", "colegio2026"));     // Usuario Secretaria
            listaPersonal.Add(new Administrativo("tramites", "documentos2026"));    // Usuario Mesa de Partes
        }
 
        public bool Iniciarsesion()
        {
            Console.Clear();
            Console.WriteLine("============================================");
            Console.WriteLine("              INICIO DE SESIÓN              ");
            Console.WriteLine("============================================");
 
            Console.Write("Ingrese su Usuario: ");
            string usuario = Console.ReadLine();
 
            Console.Write("Ingrese su Contraseña: ");
            string contrasena = Console.ReadLine();
 
            // Validaciones básicas de campos vacíos
            if (string.IsNullOrWhiteSpace(usuario) || string.IsNullOrWhiteSpace(contrasena))
            {
                Console.WriteLine("El usuario o la contraseña no pueden estar vacíos.");
                return false;
            }
 
            // Buscamos si existe coincidencia exacta en nuestra lista
            foreach (var personal in listaPersonal)
            {
                if (personal.Usuario == usuario && personal.Contrasena == contrasena)
                {
                    Console.WriteLine($"¡Acceso Concedido! Bienvenido al sistema {usuario}");
                    // Aquí puedes guardar el estado o llamar directamente al menú de estudiantes
                    return true;
                }
            }
 
            Console.WriteLine("Usuario o contraseña incorrectos. Intentelo nuevamente.");
            return false;
        }
 
        public void Registrodepersonal()
        {
            Console.Clear();
            Console.WriteLine("============================================");
            Console.WriteLine("  REGISTRARSE COMO PERSONAL ADMINISTRATIVO  ");
            Console.WriteLine("============================================");
 
            Console.Write("Defina el Nombre de Usuario: ");
            string nuevoUsuario = Console.ReadLine();
 
            Console.Write("Defina la Contraseña de Acceso: ");
            string nuevaContrasena = Console.ReadLine();
 
            // Validación de campos vacíos
            if (string.IsNullOrWhiteSpace(nuevoUsuario) || string.IsNullOrWhiteSpace(nuevaContrasena))
            {
                Console.WriteLine("No se permiten campos vacíos para el registro.");
                return;
            }
 
            // Validación de duplicados: Evitar registrar el mismo nombre de usuario
            foreach (var personal in listaPersonal)
            {
                if (personal.Usuario.Equals(nuevoUsuario, StringComparison.OrdinalIgnoreCase))
                {
                    Console.WriteLine($"El usuario '{nuevoUsuario}' ya se encuentra registrado.");
                    return;
                }
            }
 
            // Si pasa las validaciones, creamos el objeto e insertamos en la lista
            Administrativo nuevoPersonal = new Administrativo(nuevoUsuario, nuevaContrasena);
            listaPersonal.Add(nuevoPersonal);
 
            Console.WriteLine("\n¡Personal Administrativo registrado con éxito!");
            Console.WriteLine("Ya puede utilizar estas credenciales para iniciar sesión.");
        }
    }
}