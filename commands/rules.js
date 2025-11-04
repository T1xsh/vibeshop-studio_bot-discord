const { SlashCommandBuilder } = require('discord.js');
const { createEmbed } = require('../utils/embed');

const ROLE_CHANNEL_ID = '1344058008111546368';

const roleReactions = {
  '✅': '1432033534838833293', // white_check_mark
  '<:vibesohp:1432037122528903299>': '', // custom emoji (pas de rôle)
  '🇫🇷': '1432034282049769615', // flag_fr
  '🇬🇧': '1432034330141790229', // flag_gb
  '🆕': '1432034030815154327', // new
  '🔄': '1432034092257644575', // repeat
  '🎉': '1432034146364162159', // tada
  '🧰': '1432034194548326463', // toolbox
};

function getEmojiKey(emoji) {
  if (emoji.id) return `<:${emoji.name}:${emoji.id}>`;
  return emoji.name;
}
module.exports = {
  data: new SlashCommandBuilder()
    .setName('rules')
    .setDescription('Gère le message des règles')
    .addSubcommand(sub =>
      sub
        .setName('add')
        .setDescription('Envoie le message des règles dans le salon prévu')
    ),

  async execute(interaction) {
    if (!interaction.member.permissions.has('Administrator')) {
      return interaction.reply({
        content: '❌ Tu n’as pas la permission d’utiliser cette commande.',
        ephemeral: true
      });
    }

    await interaction.deferReply({ ephemeral: true });

    const channel = interaction.guild.channels.cache.get(ROLE_CHANNEL_ID);
    if (!channel) {
      return
    }

    const embed = createEmbed({
      title: '📜・Règlement du Serveur – VibeShop & Sélection des rôles',
      description: `
Bienvenue sur notre serveur ! Afin de garantir une bonne ambiance et un service de qualité pour tous, merci de lire et respecter les règles suivantes.

**🔒・Règles Générales**
  > • ❗ Respect obligatoire – Aucun comportement insultant, toxique, raciste ou discriminatoire ne sera toléré.
  > • 🚫 Pas de spam, flood ou pub – Cela inclut l’auto-promotion, les liens Discord externes, etc.
  > • 🗣️ Langage correct exigé – Aucune insulte, provocation, ou contenu NSFW.
  > • ⚖️ Pas de contenu illégal – Tout ce qui est contraire aux CGU de Discord ou aux règles de FiveM est interdit.
  > • 🛡️ Respect du staff – Toute provocation ou non-respect envers un membre du staff sera sanctionné.


**🛠️・Commandes de Scripts sur demande**
  > • 📩 Toutes les commandes se font via le salon #🎫・tickets.
  > • 💬 Une estimation de prix vous sera donnée après réception de votre demande complète.
  > • 💳 Paiement requis avant développement.
  > • 🔐 Les scripts sont livrés cryptés par défaut.
  > • 💡 Vous souhaitez un script en open source (non crypté) ? ➜ Le tarif est multiplié par deux.
  > • ⭐ Par défaut, les scripts ne sont pas exclusifs (ils peuvent être revendus).
  > • 🔒 Pour une exclusivité totale, un supplément de 7,99 € est à prévoir.
  > • ⚠️ Pas de modifications ou ajouts après livraison, sauf erreur de notre part.


**💰・Paiement & Remboursement**
  > • 🚫 Aucun remboursement ne sera effectué, sauf si nous ne pouvons pas livrer le script.
  > • ❗ Le paiement se fait avant la création du script !
  > • ✅ Une fois le paiement effectué, vous acceptez automatiquement nos conditions.
  > • ⏳ Le délai de livraison dépend de la complexité du script et sera indiqué dans le ticket.


**🔐・Confidentialité & Sécurité**
  > • 🤐 Vos idées de scripts sont confidentielles et ne seront pas revendues si vous achetez l'exclusivité totale à 7,99€.
  > • 🚷 Toute tentative de décryptage, revente ou diffusion non autorisée entraînera un ban immédiat.


**🚫・Sanctions**
  > • ⚠️ Les sanctions sont progressives mais peuvent être immédiates selon la gravité : Avertissement → Mute → Kick → Ban


** 🇫🇷 Cliquez sur les réactions ci-dessous pour choisir vos rôles.**
** 🇬🇧 Select your roles by clicking the reactions below.**
  > 🇫🇷 French
  > 🇬🇧 English
  > 🆕 New Releases
  > 🔄 Updates
  > 🎉 Giveaways
  > 🧰 Maintenance Notices


**✅・En rejoignant ce serveur :**
  Vous acceptez automatiquement ce règlement.
  Merci pour votre confiance, et bon développement sur FiveM ! 👋
`,
      color: '#5865F2',
      footer: 'VibeShop - Studio • Systeme Automatique',
      footerIcon: interaction.client.user.displayAvatarURL(),
    });

    const msg = await channel.send({ embeds: [embed] });

    for (const emoji of Object.keys(roleReactions)) {
      try {
        await msg.react(emoji);
      } catch (err) {
        console.error(`Erreur sur ${emoji} : ${err.message}`);
      }
    }

    console.log(`✅ Message des rôles envoyé (${msg.id}) dans ${channel.name}`);
  }
};
