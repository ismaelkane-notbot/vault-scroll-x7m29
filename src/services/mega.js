import { Storage } from "megajs";

export async function testMegaFolder() {
  try {
    const storage = new Storage({
      folder:
        "https://mega.nz/folder/VyInBKrL#ok_0L6FQsIEEo-g2KdqMGw",
    });

    await new Promise((resolve, reject) => {
      storage.ready = resolve;
      storage.on("error", reject);
    });

    console.log("Fichiers trouvés :", storage.root.children.length);

    storage.root.children.forEach((file) => {
      console.log(file.name);
    });
  } catch (err) {
    console.error(err);
  }
}