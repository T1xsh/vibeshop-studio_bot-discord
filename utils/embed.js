const { EmbedBuilder } = require('discord.js');

/**
 * Crée un embed personnalisé
 * @param {Object} options
 * @param {string} [options.title] - Titre de l'embed
 * @param {string} [options.description] - Description du message
 * @param {string} [options.color='#2b2d31'] - Couleur (hex ou Discord color constant)
 * @param {string} [options.thumbnail] - URL d'une image miniature
 * @param {string} [options.image] - Image principale
 * @param {string} [options.footer] - Texte du pied de page
 * @param {string} [options.footerIcon] - Icône du pied de page
 * @param {string} [options.author] - Auteur
 * @param {string} [options.authorIcon] - Icône de l’auteur
 * @param {Array} [options.fields] - Champs [{ name, value, inline }]
 * @returns {EmbedBuilder}
 */
function createEmbed(options = {}) {
  const {
    title,
    description,
    color = '#2b2d31',
    thumbnail,
    image,
    footer,
    footerIcon,
    author,
    authorIcon,
    fields = []
  } = options;

  const embed = new EmbedBuilder()
    .setColor(color);

  if (title) embed.setTitle(title);
  if (description) embed.setDescription(description);
  if (thumbnail) embed.setThumbnail(thumbnail);
  if (image) embed.setImage(image);
  if (footer) embed.setFooter({ text: footer, iconURL: footerIcon || null });
  if (author) embed.setAuthor({ name: author, iconURL: authorIcon || null });
  if (fields.length > 0) embed.addFields(fields);

  embed.setTimestamp();

  return embed;
}

module.exports = { createEmbed };
