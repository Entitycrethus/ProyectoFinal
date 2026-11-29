using FundamentosDeAlgoritmos;
using System;
using System.Collections.Generic;
using System.IO;
using System.Text;
using static FundamentosDeAlgoritmos.ConsolaUI;
using static FundamentosDeAlgoritmos.ArchivoServicio;
using static FundamentosDeAlgoritmos.GestorEstudiantes;
using static FundamentosDeAlgoritmos.ValidadorEstudiante;
 
namespace FundamentosDeAlgoritmos
{
    class Program
    {
        static void Main()
        {
            Console.OutputEncoding = Encoding.UTF8;
            ArchivoServicio archivoServicio = new ArchivoServicio();
            GestorEstudiantes gestor = new GestorEstudiantes(archivoServicio);
            GestorAdministrativos gestorAdmin = new GestorAdministrativos();
 
            int op;
            do
            {
                // Muestra el menú principal 
                MenuAdministrativo();
                op = LeerEntero("Seleccione una opción: ", 0, 2);
                Console.WriteLine();
 
                switch (op)
                {
                    case 1:
                        // (true si el usuario ingresó correctamente y false si falló).*
                        bool loginExitoso = gestorAdmin.Iniciarsesion();
 
                        if (loginExitoso)
                        {
                            int opcionEstudiante;
                            do
                            {
                                MostrarMenu(gestor.CantidadEstudiantes);
                                opcionEstudiante = LeerEntero("Seleccione una opción: ", 0, 5);
                                Console.WriteLine();
 
                                switch (opcionEstudiante)
                                {
                                    case 1: gestor.RegistrarEstudiante(); break;
                                    case 2: gestor.BuscarEstudiante(); break;
                                    case 3: gestor.ModificarEstudiante(); break;
                                    case 4: gestor.OrdenarYListar(); break;
                                    case 5: gestor.ListarTodos(); break;
                                    case 0: Console.WriteLine("Cerrando sesión de administrador..."); break;
                                }
 
                                if (opcionEstudiante != 0)
                                {
                                    Console.WriteLine("Presione una tecla para continuar...");
                                    Console.ReadKey(true);
                                }
                            }
                            while (opcionEstudiante != 0); // Al presionar 0, sale del menú de estudiantes y vuelve al menú administrativo
                        }
                        break;
 
                    case 2:
                        // Registrar nuevo personal
                        gestorAdmin.Registrodepersonal();
                        break;
 
                    case 0:
                        Console.WriteLine("Datos guardados. Saliendo del sistema...");
                        break;
                }
 
                if (op != 0)
                {
                    Console.WriteLine("Presione una tecla para continuar...");
                    Console.ReadKey(true);
                }
            }
            while (op != 0); // Cierra completamente el programa si op es 0
        }
        // Método auxiliar - Menú administrativo
        static void MenuAdministrativo()
        {
            Console.Clear();
            Console.WriteLine("=================================================");
            Console.WriteLine("     I.E. N.º 80892 Los Pinos - SECRETARÍA     ");
            Console.WriteLine("=================================================");
            Console.WriteLine(" 1. Iniciar Sesión ");
            Console.WriteLine(" 2. Registrar Nuevo Personal");
            Console.WriteLine(" 0. Salir");
            Console.WriteLine("=================================================");
        }
    }
}