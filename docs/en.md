# Snapmaker

Monitor a Snapmaker 3D printer, CNC or laser machine from Gladys, entirely on your local network.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Snapmaker** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

1. Enable the Wi-Fi of the machine and note its IP address (Settings > Wi-Fi on the touchscreen).
2. In the **Configuration** tab, enter it in **Machine address** and save.
3. Run **Connect to the machine**, then accept the request on the machine touchscreen.
4. Run **Test the connection**: the status of the machine is displayed.
5. Optional: change the refresh interval (30 s by default, 10 s minimum).

## Usage

The integration creates one **Snapmaker** device with: status, print progress, nozzle temperature, heated bed temperature, remaining time, file name and enclosure door. Everything is read locally through the HTTP API of Snapmaker 2.0 machines (port 8080): no cloud, no account. The pairing token is stored in the integration data volume. If the machine is off or unreachable, the connection status turns to an error until it answers again.

## Scenes and dashboards

- **Triggers**: _Job started_, _Job finished_ (a manual stop does not count) and _Filament out_, with the file name as a variable.
- **Actions**: _Refresh the machine status_, _Pause the job_ and _Resume the job_.
- **Widget**: _Snapmaker status_ shows the state, progress, temperatures and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-snapmaker/issues).
