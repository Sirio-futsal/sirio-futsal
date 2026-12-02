import { useState } from 'react'
import { useApp } from '../../estado.jsx'
import { EncabezadoPanel, NavPanel } from './Comun.jsx'
import { Interruptor, nombreEquipo } from '../../componentes/comunes.jsx'
import { esAdmin, equiposEditables, puedeAparecerEnFotos, fotoEquipoPublicable } from '../../datos/reglas.js'
import { subirImagen, borrarImagen } from '../../datos/nube.js'

function estadoAut(j) {
  return puedeAparecerEnFotos(j)
    ? { texto: 'Autoriza aparecer en fotos', clase: 'insignia-ok' }
    : { texto: 'Sin autorización de fotos', clase: 'insignia-alerta' }
}

const MAIL_OK = /^\S+@\S+\.\S+$/

function EditorJugador({ j, alCerrar }) {
  const { ejecutar, mostrarToast } = useApp()
  const [f, setF] = useState({
    nombre: j.nombre, apellido: j.apellido, dorsal: String(j.dorsal || ''), posicion: j.posicion === '—' ? '' : j.posicion, esMenor: j.esMenor,
    email: j.contacto?.email || '', tipo: j.contacto?.tipo || 'responsable',
  })
  const [baja, setBaja] = useState(false)
  const guardar = (activo = j.activo !== false) => {
    if (!f.nombre.trim() || !f.apellido.trim()) { mostrarToast('Completá nombre y apellido.', 'error'); return }
    const mail = f.email.trim()
    if (mail && !MAIL_OK.test(mail)) { mostrarToast('Ese email no parece válido.', 'error'); return }
    const jugador = {
      id: j.id, equipoId: j.equipoId, nombre: f.nombre.trim(), apellido: f.apellido.trim(), dorsal: Number(f.dorsal) || 0, posicion: f.posicion.trim() || '—',
      esMenor: f.esMenor, activo, contacto: mail ? { email: mail, tipo: f.tipo } : null,
    }
    if (ejecutar('jugador/editar', { jugador })) {
      mostrarToast(activo === (j.activo !== false) ? 'Jugador guardado.' : activo ? 'Jugador reactivado.' : 'Jugador dado de baja. Sigue guardado, solo deja de aparecer.')
      alCerrar()
    }
  }
  return (
    <div className="form" style={{ paddingTop: 4 }}>
      <div className="grilla-2">
        <div className="campo"><label htmlFor={`ej-n-${j.id}`}>Nombre</label><input id={`ej-n-${j.id}`} className="control" value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} autoComplete="off" /></div>
        <div className="campo"><label htmlFor={`ej-a-${j.id}`}>Apellido</label><input id={`ej-a-${j.id}`} className="control" value={f.apellido} onChange={(e) => setF({ ...f, apellido: e.target.value })} autoComplete="off" /></div>
        <div className="campo"><label htmlFor={`ej-d-${j.id}`}>Camiseta</label><input id={`ej-d-${j.id}`} className="control num" inputMode="numeric" value={f.dorsal} onChange={(e) => setF({ ...f, dorsal: e.target.value.replace(/\D/g, '').slice(0, 2) })} /></div>
        <div className="campo"><label htmlFor={`ej-p-${j.id}`}>Posición</label><input id={`ej-p-${j.id}`} className="control" value={f.posicion} onChange={(e) => setF({ ...f, posicion: e.target.value })} /></div>
      </div>
      <label className="check" htmlFor={`ej-m-${j.id}`}><input id={`ej-m-${j.id}`} type="checkbox" checked={f.esMenor} onChange={(e) => setF({ ...f, esMenor: e.target.checked })} />Es menor de edad</label>
      <div className="campo">
        <label htmlFor={`ej-e-${j.id}`}>Email para avisos y convocatorias</label>
        <input id={`ej-e-${j.id}`} type="email" className="control" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="off" placeholder="mail@ejemplo.com" />
      </div>
      <div className="campo">
        <label htmlFor={`ej-t-${j.id}`}>Ese email es de</label>
        <select id={`ej-t-${j.id}`} className="control" value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value })}>
          <option value="responsable">Madre, padre o responsable</option>
          <option value="jugador">El propio jugador</option>
        </select>
      </div>
      <span className="ayuda">Un solo email por jugador. Solo lo ve el cuerpo técnico de este equipo y la administradora.</span>
      <button type="button" className="btn btn-primario" onClick={() => guardar()}>Guardar</button>
      {j.activo === false ? (
        <button type="button" className="btn btn-secundario" onClick={() => guardar(true)}>Reactivar jugador</button>
      ) : baja ? (
        <div className="grilla-2">
          <button type="button" className="btn btn-secundario" onClick={() => setBaja(false)}>Cancelar</button>
          <button type="button" className="btn btn-peligro" onClick={() => guardar(false)}>Sí, dar de baja</button>
        </div>
      ) : (
        <button type="button" className="btn btn-peligro" onClick={() => setBaja(true)}>Dar de baja</button>
      )}
    </div>
  )
}

function EditorAutorizacion({ j, alCerrar }) {
  const { ejecutar, mostrarToast } = useApp()
  const [imagen, setImagen] = useState(puedeAparecerEnFotos(j))
  const [fecha, setFecha] = useState(j.autorizacion.fecha || '')
  const guardar = () => {
    if (imagen && !fecha) {
      mostrarToast('Indicá la fecha en que se firmó la autorización.', 'error')
      return
    }
    const autorizacion = imagen ? { nombre: 'corto', imagen: true, fecha } : { nombre: null, imagen: false, fecha: null }
    if (ejecutar('jugador/autorizacion', { jugadorId: j.id, autorizacion })) {
      mostrarToast('Autorización guardada.')
      alCerrar()
    }
  }
  return (
    <div className="form" style={{ paddingTop: 4 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <span style={{ fontWeight: 600, fontSize: 14 }}>Autoriza aparecer en fotos y videos del club</span>
        <Interruptor activo={imagen} etiqueta="Autoriza aparecer en fotos" onCambio={setImagen} />
      </div>
      {imagen ? (
        <div className="campo">
          <label htmlFor={`aut-fecha-${j.id}`}>Autorización firmada el</label>
          <input id={`aut-fecha-${j.id}`} type="date" className="control" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </div>
      ) : null}
      <span className="ayuda">
        {imagen ? 'Puede figurar en la foto del equipo y en la galería.' : 'Mientras falte esta autorización, la foto del equipo no se publica.'}
      </span>
      <div className="grilla-2">
        <button type="button" className="btn btn-secundario" onClick={alCerrar}>Cancelar</button>
        <button type="button" className="btn btn-primario" onClick={guardar}>Guardar</button>
      </div>
    </div>
  )
}

export default function PanelPlanteles() {
  const { estado, usuario, ejecutar, mostrarToast, categoriaPorId } = useApp()
  const admin = esAdmin(usuario)
  const mios = equiposEditables(usuario, estado.equipos)
  const [equipoId, setEquipoId] = useState(mios.find((e) => estado.jugadores.some((j) => j.equipoId === e.id))?.id || mios[0]?.id)
  const [abierto, setAbierto] = useState(null)
  const [vistaLista, setVistaLista] = useState('activos')
  const [editando, setEditando] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [entrenador, setEntrenador] = useState(null)
  const [subiendo, setSubiendo] = useState(false)
  const [nuevo, setNuevo] = useState({ nombre: '', apellido: '', dorsal: '', posicion: '', esMenor: true, email: '', tipo: 'responsable' })

  const equipo = mios.find((e) => e.id === equipoId)
  if (!equipo) return null
  const todos = estado.jugadores.filter((j) => j.equipoId === equipo.id).sort((a, b) => a.dorsal - b.dorsal)
  const jugadores = todos.filter((j) => j.activo !== false)
  const inactivos = todos.filter((j) => j.activo === false)
  const pendientes = jugadores.filter((j) => !puedeAparecerEnFotos(j))
  const q = busqueda.trim().toLowerCase()
  const base = vistaLista === 'pend' ? pendientes : vistaLista === 'inactivos' ? inactivos : jugadores
  const lista = q ? base.filter((j) => `${j.nombre} ${j.apellido}`.toLowerCase().includes(q) || `${j.apellido} ${j.nombre}`.toLowerCase().includes(q)) : base
  const foto = fotoEquipoPublicable(equipo, jugadores)

  const guardarEntrenador = () => {
    if (ejecutar('equipo/entrenador', { equipoId: equipo.id, entrenador: (entrenador ?? equipo.entrenador ?? '').trim() })) {
      mostrarToast('Entrenador guardado.')
      setEntrenador(null)
    }
  }
  const pool = [...new Set([equipo.fotoUrl, ...(equipo.fotos || [])].filter(Boolean))]
  const agregarFotos = async (e) => {
    const archivos = [...(e.target.files || [])]
    e.target.value = ''
    if (!archivos.length) return
    setSubiendo(true)
    const urls = []
    try {
      for (const f of archivos) urls.push(await subirImagen(f, `equipos/${equipo.id}`))
    } catch (err) {
      mostrarToast(err.message || 'No se pudo subir alguna foto.', 'error')
    }
    if (urls.length && ejecutar('equipo/fotos', { equipoId: equipo.id, fotos: [...pool, ...urls] })) {
      mostrarToast(urls.length === 1 ? 'Foto agregada.' : `${urls.length} fotos agregadas.`)
    }
    setSubiendo(false)
  }
  const quitarFoto = (url) => {
    if (ejecutar('equipo/fotos', { equipoId: equipo.id, fotos: pool.filter((u) => u !== url) })) {
      borrarImagen(url)
      mostrarToast('Foto quitada.')
    }
  }

  const agregar = (e) => {
    e.preventDefault()
    if (!nuevo.nombre.trim() || !nuevo.apellido.trim()) {
      mostrarToast('Completá nombre y apellido.', 'error')
      return
    }
    const mail = nuevo.email.trim()
    if (mail && !MAIL_OK.test(mail)) {
      mostrarToast('Ese email no parece válido.', 'error')
      return
    }
    const ok = ejecutar('jugador/agregar', {
      jugador: { equipoId: equipo.id, nombre: nuevo.nombre.trim(), apellido: nuevo.apellido.trim(), dorsal: Number(nuevo.dorsal) || 0, posicion: nuevo.posicion.trim() || '—', esMenor: nuevo.esMenor, activo: true, contacto: mail ? { email: mail, tipo: nuevo.tipo } : null, autorizacion: { nombre: null, imagen: false, fecha: null } },
    })
    if (ok) {
      mostrarToast(admin ? 'Jugador agregado. Falta cargar su autorización de fotos.' : 'Jugador agregado. La administradora tiene que cargar su autorización de fotos.')
      setNuevo({ nombre: '', apellido: '', dorsal: '', posicion: '', esMenor: nuevo.esMenor, email: '', tipo: 'responsable' })
    }
  }

  return (
    <>
      <EncabezadoPanel />
      <main className="contenido g">
        <h1 className="h1">Equipo</h1>
        <div className="campo">
          <label htmlFor="pl-equipo">Equipo</label>
          <select id="pl-equipo" className="control" value={equipo.id} onChange={(e) => { setEquipoId(e.target.value); setAbierto(null) }}>
            {mios.map((e) => <option key={e.id} value={e.id}>{nombreEquipo(e, categoriaPorId)}</option>)}
          </select>
        </div>

        <section className="tarjeta seccion" style={{ padding: 14 }}>
          <h2 className="h2" style={{ fontSize: 20 }}>Lo que se ve en la app</h2>
          {admin ? (
            <div className="campo">
              <label htmlFor="eq-entrenador">Entrenador (se publica su nombre)</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input id="eq-entrenador" className="control" style={{ flex: 1 }} value={entrenador ?? equipo.entrenador ?? ''} onChange={(e) => setEntrenador(e.target.value)} autoComplete="off" />
                <button type="button" className="btn btn-primario" onClick={guardarEntrenador}>Guardar</button>
              </div>
            </div>
          ) : (
            <span className="chico">Entrenador: <b>{equipo.entrenador || 'sin cargar'}</b></span>
          )}
          {admin ? (
            <div className="seccion">
              {pool.length ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {pool.map((u) => (
                    <div key={u} style={{ position: 'relative' }}>
                      <img src={u} alt="Foto del equipo" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 10 }} />
                      <button type="button" aria-label="Quitar foto" onClick={() => quitarFoto(u)}
                        style={{ position: 'absolute', top: 4, right: 4, width: 28, height: 28, borderRadius: '50%', border: 0, background: 'rgba(0,0,0,.7)', color: '#fff', fontSize: 16 }}>×</button>
                    </div>
                  ))}
                </div>
              ) : null}
              <label className="btn btn-secundario" style={{ textAlign: 'center', cursor: subiendo ? 'wait' : 'pointer' }}>
                {subiendo ? 'Subiendo…' : pool.length ? 'Agregar más fotos' : 'Subir fotos del equipo'}
                <input type="file" accept="image/*" multiple onChange={agregarFotos} disabled={subiendo} style={{ display: 'none' }} />
              </label>
              <span className="ayuda">Podés subir varias: la app muestra una distinta cada 24 hs. Solo se publican cuando todos los jugadores del equipo tienen autorización para aparecer en fotos.</span>
            </div>
          ) : null}
        </section>

        <div className="tarjeta fila" style={{ alignItems: 'flex-start' }}>
          <span className="crece">
            <span style={{ fontWeight: 600 }}>Foto del equipo</span>
            <span className="mini suave">
              {!equipo.fotoCargada ? 'Todavía no se cargó.' : foto ? 'Cargada y publicada.' : `Cargada pero oculta: ${pendientes.length} sin autorización de imagen.`}
            </span>
          </span>
          <span className={`insignia ${foto ? 'insignia-ok' : 'insignia-alerta'}`}>{foto ? 'Publicada' : 'No publicada'}</span>
        </div>

        <div className="seccion-cabeza">
          <h2 className="h2" style={{ fontSize: 20 }}>Jugadores</h2>
          <span className="mini suave">Lista interna, no se publica</span>
        </div>
        <div className="campo">
          <label htmlFor="pl-buscar">Buscar por nombre</label>
          <input id="pl-buscar" type="search" className="control" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} autoComplete="off" />
        </div>
        <div className="chips">
          <button type="button" className="chip" aria-pressed={vistaLista === 'activos'} onClick={() => setVistaLista('activos')}>Activos ({jugadores.length})</button>
          <button type="button" className="chip" aria-pressed={vistaLista === 'pend'} onClick={() => setVistaLista('pend')}>Autorización incompleta ({pendientes.length})</button>
          <button type="button" className="chip" aria-pressed={vistaLista === 'inactivos'} onClick={() => setVistaLista('inactivos')}>De baja ({inactivos.length})</button>
        </div>

        {lista.length === 0 ? <div className="tarjeta vacio">{q ? 'No hay jugadores con ese nombre.' : vistaLista === 'inactivos' ? 'No hay jugadores de baja.' : vistaLista === 'pend' ? 'Todos tienen la autorización completa.' : 'Este equipo todavía no tiene jugadores cargados.'}</div> : (
          <div className="lista">
            {lista.map((j) => {
              const est = estadoAut(j)
              const abiertoAca = abierto === j.id
              const editandoAca = editando === j.id
              return (
                <div key={j.id} style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="dorsal num" style={{ fontSize: 20 }}>{j.dorsal}</span>
                    <span className="crece" style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span style={{ fontWeight: 600 }}>{j.nombre} {j.apellido}</span>
                      <span className="mini suave">{j.posicion}{j.esMenor ? ' · Menor de edad' : ''}</span>
                    </span>
                    <button type="button" className="link-btn" aria-expanded={editandoAca} onClick={() => { setEditando(editandoAca ? null : j.id); setAbierto(null) }}>{editandoAca ? 'Cerrar' : 'Editar'}</button>
                    {admin ? (
                      <button type="button" className="link-btn" aria-expanded={abiertoAca} onClick={() => { setAbierto(abiertoAca ? null : j.id); setEditando(null) }}>{abiertoAca ? 'Cerrar' : 'Autorización'}</button>
                    ) : null}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <span className={`insignia ${est.clase}`}>{est.texto}</span>
                    {j.activo === false ? <span className="insignia insignia-neutra">De baja</span> : null}
                    {j.contacto ? null : <span className="insignia insignia-alerta">Sin email</span>}
                  </div>
                  {editandoAca ? <EditorJugador j={j} alCerrar={() => setEditando(null)} /> : null}
                  {admin && abiertoAca ? <EditorAutorizacion j={j} alCerrar={() => setAbierto(null)} /> : null}
                </div>
              )
            })}
          </div>
        )}
        {!admin ? <p className="ayuda" style={{ margin: 0 }}>Las autorizaciones de fotos las carga solo la administradora.</p> : null}

        <form className="tarjeta form" style={{ padding: 14 }} onSubmit={agregar}>
          <h2 className="h2" style={{ fontSize: 20 }}>Agregar jugador</h2>
          <div className="grilla-2">
            <div className="campo"><label htmlFor="nj-nombre">Nombre</label><input id="nj-nombre" className="control" value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} autoComplete="off" /></div>
            <div className="campo"><label htmlFor="nj-apellido">Apellido</label><input id="nj-apellido" className="control" value={nuevo.apellido} onChange={(e) => setNuevo({ ...nuevo, apellido: e.target.value })} autoComplete="off" /></div>
            <div className="campo"><label htmlFor="nj-dorsal">Dorsal</label><input id="nj-dorsal" className="control num" inputMode="numeric" value={nuevo.dorsal} onChange={(e) => setNuevo({ ...nuevo, dorsal: e.target.value.replace(/\D/g, '').slice(0, 2) })} /></div>
            <div className="campo"><label htmlFor="nj-pos">Posición</label><input id="nj-pos" className="control" value={nuevo.posicion} onChange={(e) => setNuevo({ ...nuevo, posicion: e.target.value })} /></div>
          </div>
          <div className="campo"><label htmlFor="nj-email">Email para avisos y convocatorias (opcional)</label><input id="nj-email" type="email" className="control" value={nuevo.email} onChange={(e) => setNuevo({ ...nuevo, email: e.target.value })} autoComplete="off" placeholder="mail@ejemplo.com" /></div>
          <div className="campo"><label htmlFor="nj-tipo">Ese email es de</label><select id="nj-tipo" className="control" value={nuevo.tipo} onChange={(e) => setNuevo({ ...nuevo, tipo: e.target.value })}><option value="responsable">Madre, padre o responsable</option><option value="jugador">El propio jugador</option></select></div>
          <label className="check" htmlFor="nj-menor"><input id="nj-menor" type="checkbox" checked={nuevo.esMenor} onChange={(e) => setNuevo({ ...nuevo, esMenor: e.target.checked })} />Es menor de edad</label>
          <span className="ayuda">No se cargan DNI, fecha de nacimiento ni domicilio. La lista es interna y el email solo lo ve el cuerpo técnico del equipo.</span>
          <button type="submit" className="btn btn-primario">Agregar</button>
        </form>
      </main>
      <NavPanel actual="panel-planteles" />
    </>
  )
}
