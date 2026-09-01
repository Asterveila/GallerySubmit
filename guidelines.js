const guidelinesText = `
# Guidelines [ENG]
Icon Gallery is a pretty simple project, so the guidelines are pretty simple too.
Failure to follow any of these guidelines will result in your icons getting rejected.
Ignoring these rules multiple times will get you banned from submitting icons entirely.

## - No Pre-Colored/Non-Customizable (Colorable) Icons
The Gallery is meant to hold icons that everyone can enjoy in their own clients, with their own colors, along with their own icon sets and enjoy them however they'd like.
Please do NOT submit icons that can't be colored by the Player's chosen colors such as (but not limited to):
- PNG images slapped on top of icons
- Icons that are pre-colored (pre-coloring only specific parts of an icon is fine as long as its on the extra layer)
- Icons that are just an image in place

## - No stolen Icons
By submitting an icon you agree and admit that you either:
- OWN the icon ENTIRELY (You made it yourself or collabed on it and got permission)
- Got permission from the original author to submit the icon.
If you're submitting a public, well known icon under the original Artists' name, this is most likely okay, as it helps Icon Gallery's goal of always crediting popular icons!

## - ALWAYS Playtest your icons
Please verify your icons work properly in-game and they look good enough for you before you submit them!
Any icons that are broken, don't load in-game, have plist or spritesheet issues or anything of the sort, will be rejected immediately.

## - Format your submission properly
Failure to format your submission properly (Wrong icon format, wrong gamemode, medium quality files, etc) will most likely get your submission rejected.
Again, join the discord to know the reason your submission was rejected so you can re submit!

## - No NSFW or sensitive content
Submitted icons can NOT contain **ANY KIND** of NSFW imagery. Including but not limited to:
- Adult imagery (Suggestive stuff will be considered depending on how strong, but is likely to be rejected.)
- Rude speech (Extreme swearing on Icon Names, descriptions, or even icons themselves)
- Hate speech (ANY kind of hate towards any group of people, Homophobia, Transphobia, Racism, either spoken or via imagery.)
- Politics are strictly forbidden.

## - No spamming the same icon to the queue
Repeatedly submitting the same icon to the queue, whether it's already accepted or not, will get your spam rejected.
We recommend you join my (Sarah's) Discord Server to see updates on accepted/rejected icons to see any new additions, as well as see if your stuff was reviewed!

# Guidelines [ESP]
Icon Gallery es un proyecto bastante sencillo, por lo que las normas también lo son.
El incumplimiento de cualquiera de estas normas dará lugar al rechazo de tus iconos.
Ignorar estas reglas varias veces te impedirá enviar iconos por completo.

## - No se admiten iconos precoloreados ni no personalizables (que no se puedan colorear)
La Galería está pensada para albergar iconos que todo el mundo pueda disfrutar en sus propios clientes, con sus propios colores, junto con sus propios conjuntos de iconos, y disfrutarlos como mejor les parezca.
Por favor, NO envíes iconos que no puedan colorearse con los colores elegidos por el jugador, tales como (entre otros):
- Imágenes PNG superpuestas sobre los iconos
- Iconos precoloreados (se permite precolorear solo partes específicas de un icono siempre que se haga en la capa 'extra')
- Iconos que son simplemente una imagen colocada en su lugar

## - No se permiten iconos robados
Al enviar un icono, aceptas y admites que:
- Eres el PROPIETARIO TOTAL del icono (lo creaste tú mismo o colaboraste en su creación y obtuviste permiso).
- Obtuviste permiso del autor original para enviar el icono.
Si estás enviando un ícono público y conocido bajo el nombre del artista original, lo más probable es que esté bien, ya que esto ayuda al objetivo de Icon Gallery de siempre dar crédito a los íconos populares.

## - SIEMPRE Testea tus iconos
Porfavor verifica que tus iconos funcionan correctamente dentro del juego y se ven bien antes de que los subas!
Cualquier ciono que esté roto, no cargue en el juego, tenga errores en el png o el plist o cualquier cosa similar, será rechazado inmediatamente.

## - Formatea tu envío correctamente
Si no formateas tu envío correctamente (formato de icono incorrecto, modo de juego incorrecto, archivos de calidad media, etc.), lo más probable es que tu envío sea rechazado.
Una vez más, ¡únete al Discord para saber por qué se rechazó tu envío y así poder volver a enviarlo!

## - No se permite NSFW ni contenido sensible
Los iconos enviados NO pueden contener **NINGÚN TIPO** de imágenes NSFW. Esto incluye, entre otros:
- Imágenes para adultos (el contenido sugerente se evaluará según su intensidad, pero es probable que sea rechazado).
- Lenguaje grosero (palabras malsonantes extremas en los nombres de los iconos, las descripciones o incluso en los propios iconos).
- Discurso de odio (CUALQUIER tipo de odio hacia cualquier grupo de personas, homofobia, transfobia, racismo, ya sea verbal o a través de imágenes).

## - No envíes el mismo ícono repetidamente a la cola
Enviar repetidamente el mismo ícono a la cola, ya sea que haya sido aceptado o no, hará que tu spam sea rechazado.
Te recomendamos que te unas a mi (de Sarah) servidor de Discord para ver las actualizaciones sobre los íconos aceptados/rechazados, así como para ver si se han añadido nuevos y si tu material ha sido revisado.

`;

function parseMarkdown(md) {
    return md.split('\n').map(line => {
        line = line.trim();
        if (!line) return '<br>';
        if (line.startsWith('### ')) return `<h3 class="font-pusab" style="margin-top:6px; margin-bottom:5px; font-size:1.2rem; color: #fbff00; paint-order: stroke fill; -webkit-text-stroke: 4px black;">${escapeHtml(line.slice(4))}</h3>`;
        if (line.startsWith('## ')) return `<h2 class="font-golden" style="margin-bottom:8px; font-size:1.7rem; -webkit-text-stroke: 1.45px black; filter: drop-shadow(2px 3px 0px rgba(0,0,0,0.3));">${escapeHtml(line.slice(3))}</h2>`;
        if (line.startsWith('# ')) return `<h1 class="font-pusab" style="margin-top:10px; margin-bottom:10px; font-size:2rem; -webkit-text-stroke: 7px black; filter: drop-shadow(3px 4px 0px rgba(0,0,0,0.3)); paint-order: stroke fill;">${escapeHtml(line.slice(2))}</h1>`;
        
        let parsedLine = escapeHtml(line).replace(/\*\*(.*?)\*\*/g, '<strong style="color: #fff;">$1</strong>');
        return `<p style="margin-bottom: 8px; line-height: 1.4; color: #e0e0e0;">${parsedLine}</p>`;
    }).join('');
}