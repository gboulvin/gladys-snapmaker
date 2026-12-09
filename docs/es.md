# Snapmaker

Supervisa una impresora 3D, CNC o láser Snapmaker desde Gladys, completamente en tu red local.

## Instalación

1. En Gladys, abre **Integraciones** y luego la tienda de integraciones externas.
2. Busca **Snapmaker** y haz clic en **Instalar**.
3. Espera a que arranque el contenedor: la integración aparece en la lista.

## Configuración

1. Activa el Wi-Fi de la máquina y anota su dirección IP (Ajustes > Wi-Fi en la pantalla táctil).
2. En la pestaña **Configuración**, introdúcela en **Dirección de la máquina** y guarda.
3. Ejecuta **Conectar con la máquina** y acepta la solicitud en la pantalla táctil.
4. Ejecuta **Probar la conexión**: se muestra el estado de la máquina.
5. Opcional: cambia el intervalo de actualización (30 s por defecto, mínimo 10 s).

## Uso

La integración crea un dispositivo **Snapmaker** con: estado, progreso, temperatura de la boquilla, temperatura de la cama caliente, tiempo restante, nombre del archivo y puerta del recinto. Todo se lee en local mediante la API HTTP de las máquinas Snapmaker 2.0 (puerto 8080): sin nube ni cuenta. El token de emparejamiento se guarda en el volumen de datos de la integración. Si la máquina está apagada o inaccesible, el estado de conexión pasa a error hasta que responda.

## Escenas y paneles

- **Disparadores**: _Trabajo iniciado_, _Trabajo terminado_ (una parada manual no cuenta) y _Filamento agotado_, con el nombre del archivo como variable.
- **Acciones**: _Actualizar el estado de la máquina_, _Pausar el trabajo_ y _Reanudar el trabajo_.
- **Widget**: _Estado del Snapmaker_ muestra estado, progreso, temperaturas y un botón de actualizar.

## Ayuda

¿Una pregunta o un problema? Pregunta en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abre una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-snapmaker/issues).
