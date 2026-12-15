import React from "react";
import PropTypes from "prop-types";
import { Tag } from "@navikt/ds-react";

function VisualChip({ text }) {
    return (
        <Tag variant="strong" data-color="accent" size="small">
            {text}
        </Tag>
    );
}

VisualChip.propTypes = {
    text: PropTypes.string.isRequired,
};

export default VisualChip;
