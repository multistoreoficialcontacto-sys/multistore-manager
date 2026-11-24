import { useEffect, useState } from "react";
import { ImagePlus, Plus, Trash2, X } from "lucide-react";

const emptyForm = { name: "", category: "", description: "", colors: ["#7C2CFF", "#C78BFF"] };

export default function BrandForm({ onClose, onSubmit, saving }) {
  const [form, setForm] = useState(emptyForm);
  const [logo, setLogo] = useState(null);
  const [banner, setBanner] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [bannerPreview, setBannerPreview] = useState("");
  const [colorInput, setColorInput] = useState("#7C2CFF");

  useEffect(() => {
    return () => {
      if (logoPreview.startsWith("blob:")) URL.revokeObjectURL(logoPreview);
      if (bannerPreview.startsWith("blob:")) URL.revokeObjectURL(bannerPreview);
    };
  }, [logoPreview, bannerPreview]);

  const changeFile = (file, type) => {
    if (!file) return;
    if (type === "logo") {
      setLogo(file);
      setLogoPreview(URL.createObjectURL(file));
    } else {
      setBanner(file);
      setBannerPreview(URL.createObjectURL(file));
    }
  };

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const addColor = () => {
    if (/^#[0-9A-Fa-f]{6}$/.test(colorInput) && !form.colors.includes(colorInput)) {
      update("colors", [...form.colors, colorInput]);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    await onSubmit({ ...form, logo, banner });
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal-panel brand-form" onSubmit={submit}>
        <div className="modal-heading">
          <div><span className="eyebrow">MULTI-STORE / NUEVA MARCA</span><h2>Crear marca</h2><p>Configurá la identidad de tu próximo negocio.</p></div>
          <button type="button" className="icon-button" onClick={onClose}><X size={19} /></button>
        </div>

        <div className="upload-grid">
          <label className="upload-box logo-upload">
            {logoPreview ? <img src={logoPreview} alt="Vista previa del logo" /> : <><ImagePlus size={25} /><strong>Subir logo</strong><small>PNG, JPG o WEBP · Máx. 8 MB</small></>}
            <input type="file" accept="image/*" onChange={(e) => changeFile(e.target.files?.[0], "logo")} />
          </label>
          <label className="upload-box banner-upload">
            {bannerPreview ? <img src={bannerPreview} alt="Vista previa del banner" /> : <><ImagePlus size={25} /><strong>Subir banner</strong><small>Imagen horizontal · Máx. 8 MB</small></>}
            <input type="file" accept="image/*" onChange={(e) => changeFile(e.target.files?.[0], "banner")} />
          </label>
        </div>

        <div className="form-grid">
          <label className="field"><span>Nombre de la marca *</span><input required maxLength="60" placeholder="Ej. SIRIO" value={form.name} onChange={(e) => update("name", e.target.value)} /></label>
          <label className="field"><span>Rubro *</span><input required maxLength="60" placeholder="Ej. Indumentaria masculina" value={form.category} onChange={(e) => update("category", e.target.value)} /></label>
          <label className="field full-field"><span>Descripción</span><textarea rows="3" maxLength="400" placeholder="Contá brevemente de qué se trata tu marca..." value={form.description} onChange={(e) => update("description", e.target.value)} /></label>
        </div>

        <div className="field color-field">
          <span>Colores de la marca</span>
          <div className="color-list">
            {form.colors.map((color, index) => <div className="color-chip" key={`${color}-${index}`}><i style={{ background: color }} /><code>{color}</code><button type="button" onClick={() => update("colors", form.colors.filter((_, i) => i !== index))} aria-label="Quitar color"><Trash2 size={13} /></button></div>)}
          </div>
          <div className="add-color-row"><input type="color" value={colorInput} onChange={(e) => setColorInput(e.target.value)} /><code>{colorInput.toUpperCase()}</code><button type="button" className="button button-secondary button-small" onClick={addColor}><Plus size={14} /> Agregar color</button></div>
        </div>

        <div className="modal-actions"><button type="button" className="button button-ghost" onClick={onClose}>Cancelar</button><button className="button button-primary" disabled={saving}>{saving ? <><span className="button-spinner" /> Guardando...</> : "Crear marca"}</button></div>
      </form>
    </div>
  );
}
